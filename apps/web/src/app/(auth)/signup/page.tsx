import { AuthPage } from "@/features/auth/components/AuthPage";
import { SignUpForm } from "@/features/auth/components/SignUpForm";

export default function SignUpPage() {
  return (
    <AuthPage
      mode="signup"
      title="Start your"
      emphasis="records."
      intro="Forward your M-Pesa messages and receipts. Jalada AI keeps track of where your money went, and has your numbers ready when you file with KRA."
      footer={{
        text: "Already have an account?",
        linkLabel: "Sign in",
        href: "/signin",
        destination: "Sign in",
      }}
    >
      <SignUpForm />
    </AuthPage>
  );
}
