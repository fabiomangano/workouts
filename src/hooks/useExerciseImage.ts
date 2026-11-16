import { useEffect, useState } from "react";

import { exerciseImageApi } from "../apis";

interface ImageState {
  id: string;
  url: string;
}

/**
 * Loads an exercise image from IndexedDB and creates a temporary object URL.
 * Automatically revokes the URL when the image changes or the component unmounts.
 *
 * @param imageId - The identifier of the image to load.
 * @returns The image URL, or undefined if unavailable.
 */
export function useExerciseImage(imageId?: string): string | undefined {
  const [imageState, setImageState] = useState<ImageState>();

  useEffect(() => {
    if (!imageId) {
      return;
    }

    let disposed = false;
    let objectUrl: string | undefined;

    async function loadImage() {
      try {
        const image = await exerciseImageApi.getById(imageId!);

        if (disposed || !image) {
          return;
        }

        objectUrl = URL.createObjectURL(image.data);

        setImageState({
          id: imageId!,
          url: objectUrl,
        });
      } catch (error) {
        if (!disposed) {
          console.error("Failed to load exercise image", error);
        }
      }
    }

    void loadImage();

    return () => {
      disposed = true;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [imageId]);

  return imageState?.id === imageId ? imageState?.url : undefined;
}
