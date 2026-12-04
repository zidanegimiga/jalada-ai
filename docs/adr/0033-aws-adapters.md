# 0033. Adapters for running on AWS

Status: Accepted
Date: 2026-12-04
Builds on: 0011 (evidence storage), 0012 (language models), 0018 (hosting), 0021 (model catalogue and fallback), 0026 (model provider for real data)

## Context
The app runs on free hosting (0018) while it finds its first users. A product that holds people's financial records and sends some of them to language models will need a home with managed keys, audit logs and models under business terms. Of the large clouds, AWS fits best: KMS for keys with every use recorded in CloudTrail, Bedrock for models from several vendors under terms that exclude training on what they are sent, and a region in Cape Town, the closest to Kenya.

Most of the app already moves without change. Postgres runs on RDS, evidence goes to S3 through the S3 API it already uses, and the API and worker are Docker images. Three things did not fit:
- Storage needed an access key and secret in settings. On AWS the right credentials are the task's own role, with nothing long-lived to leak.
- The keys that encrypt evidence sat in plain form in an environment variable. Anyone who could read the host's settings could read every stored receipt.
- No model provider reached Bedrock.

## Options considered
**Evidence keys.**
1. *A KMS call for every object.* The strongest isolation, but a network call and a charge for every upload and download, and the app stops reading evidence whenever KMS is slow.
2. *Data keys wrapped by KMS, unwrapped once at start-up.* The settings hold only wrapped keys, which are useless without permission to call KMS. The plain keys live in memory only. One KMS call per key per start.
3. *Secrets Manager holding the plain keys.* Better than a plain variable, but the key is still a readable secret, and decrypting evidence is not tied to a KMS permission.

**Bedrock.**
1. *Bedrock's OpenAI-compatible endpoint through the existing adapter.* No new code, but it covers only some models and needs a Bedrock API key in settings rather than the host's role.
2. *The Converse API through boto3.* One request shape for every model on Bedrock, with the host's role for credentials. JSON answers come from a tool the model is made to call.

## Decision
- **Storage keys are optional.** With neither `JALADA_STORAGE_ACCESS_KEY` nor `JALADA_STORAGE_SECRET_KEY`, boto3 finds credentials itself: the task role on AWS, `AWS_*` variables or a profile elsewhere. Setting only one stops start-up.
- **Evidence keys can come from KMS (option 2).** `JALADA_EVIDENCE_KEY_SOURCE=aws-kms` reads each entry of `JALADA_EVIDENCE_KEYS` as a data key wrapped by the KMS key in `JALADA_EVIDENCE_KMS_KEY`. Each unwrap pins that key and the encryption context `purpose=jalada-evidence`, so a key wrapped under any other KMS key or for any other purpose is refused. The region comes from the key's ARN. A refused or failed unwrap stops start-up with the AWS error code and nothing else. The default, `settings`, keeps today's behaviour.
- **Bedrock is a provider (option 2).** `provider = "bedrock"` in the catalogue, with `{"bedrock": {"region": "..."}}` in `JALADA_MODEL_PROVIDERS`. Bedrock errors map onto the same failure kinds as every other provider, so fallback, retries and the circuit breaker work unchanged. Each call makes one attempt; the chain decides what happens next.

Moving existing evidence across keeps it readable. A key's id is taken from the plain key, so wrapping the key already in use gives the same id:

```bash
base64 -d <<< "$CURRENT_KEY" > key.bin
aws kms encrypt --key-id <kms-key-arn> --encryption-context purpose=jalada-evidence \
  --plaintext fileb://key.bin --query CiphertextBlob --output text
rm key.bin
```

Put that value in `JALADA_EVIDENCE_KEYS` and switch the source to `aws-kms`. New keys are made with `aws kms generate-data-key --key-spec AES_256` and the same context, and go first in the list.

## Consequences
- On AWS, no long-lived secret is needed for storage, evidence keys or models: each comes from the task role, which needs `s3:GetObject` and `s3:PutObject` on the bucket, `kms:Decrypt` on the evidence key, and `bedrock:InvokeModel` on the chosen models.
- Reading the settings is no longer enough to read evidence. Revoking the role's `kms:Decrypt` locks the evidence at the next start, and every unwrap shows in CloudTrail.
- The plain keys are still in the process's memory while it runs. Per-object KMS calls would close that, at a cost that is not worth paying yet.
- Bedrock models must support tool use. Prices and model ids differ by region, so Bedrock models are added to the catalogue only once they are chosen and priced for the region in use.
- Not covered yet: infrastructure as code for the AWS account, and a move of the job queue from Postgres to SQS. The queue stays in Postgres until it is the bottleneck.
- GCP and Azure would follow the same route: their key services behind `KeySource`, and their model APIs as providers.
