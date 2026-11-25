const homeImageCache = new Map<string, { image: HTMLImageElement; promise: Promise<void> }>();

export function preloadHomeImage(src: string, priority: "high" | "low" = "low"): Promise<void> {
  const cached = homeImageCache.get(src);
  if (cached) return cached.promise;

  const image = new Image();
  image.decoding = "async";
  image.fetchPriority = priority;
  const promise = new Promise<void>((resolve, reject) => {
    image.onload = () => { void image.decode().then(resolve, resolve); };
    image.onerror = () => {
      homeImageCache.delete(src);
      reject(new Error(`Impossibile caricare l'immagine ${src}`));
    };
  });
  homeImageCache.set(src, { image, promise });
  image.src = src;
  return promise;
}

export function getHomeImageElement(src: string): HTMLImageElement | undefined {
  return homeImageCache.get(src)?.image;
}
