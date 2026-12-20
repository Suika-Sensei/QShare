import { getActive, updateAccount, useProfiles } from "./useProfiles";

/** What a person tells about themselves on the Account tab */
export interface Profile {
  name: string;
  /** A small square JPEG as a data URL */
  photo: string;
  /** A wide JPEG behind the photo, as a data URL */
  banner: string;
  age: string;
  role: string;
  company: string;
  city: string;
  about: string;
}

export function updateProfile(patch: Partial<Profile>) {
  updateAccount(patch);
}

export const isProfileEmpty = (p: Profile) =>
  !Object.values(p).some((value) => value.trim());

/** The account data of the profile that is active now */
export function useProfile(): Profile {
  return getActive(useProfiles()).account;
}

/** Cropped to the shape given, small enough to keep in the settings file */
export function imageFromFile(
  file: File,
  width: number,
  height: number,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      // the largest part of the picture with the same proportions, centred
      const scale = Math.min(image.width / width, image.height / height);
      const sw = width * scale;
      const sh = height * scale;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      canvas
        .getContext("2d")!
        .drawImage(
          image,
          (image.width - sw) / 2,
          (image.height - sh) / 2,
          sw,
          sh,
          0,
          0,
          width,
          height,
        );
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("not an image"));
    };
    image.src = url;
  });
}

export const photoFromFile = (file: File) => imageFromFile(file, 320, 320);
export const bannerFromFile = (file: File) => imageFromFile(file, 1200, 400);
