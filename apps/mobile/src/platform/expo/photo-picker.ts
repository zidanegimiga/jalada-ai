import * as ImagePicker from "expo-image-picker";

import type { Picked, PhotoPicker } from "../ports";

const OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ["images"],
  quality: 0.8,
  allowsEditing: false,
  exif: false,
  // iPhone photos are often HEIC, which Jalada AI cannot read: ask for a JPEG copy.
  preferredAssetRepresentationMode:
    ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
};

function picked(result: ImagePicker.ImagePickerResult): Picked {
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return { outcome: "cancelled" };
  return {
    outcome: "picked",
    file: { uri: asset.uri, type: asset.mimeType ?? "image/jpeg" },
  };
}

/** expo-image-picker: the system camera, and the photo picker, which needs no permission. */
export const expoPhotoPicker: PhotoPicker = {
  async takePhoto() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return { outcome: "denied" };
    return picked(await ImagePicker.launchCameraAsync(OPTIONS));
  },
  async choosePhoto() {
    return picked(await ImagePicker.launchImageLibraryAsync(OPTIONS));
  },
};
