import {
  OCRClient,
  supportsFastBuild,
} from "tesseract-wasm";

export type LocalOcrPage = {
  fileName: string;
  text: string;
  confidence: number;
  wordCount: number;
  durationMs: number;
};

export type LocalOcrResult = {
  pages: LocalOcrPage[];
  combinedText: string;
  confidence: number;
  wordCount: number;
  durationMs: number;
};

async function loadBinary(
  url: string
): Promise<ArrayBuffer> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(
      `Could not load local OCR asset: ${url}`
    );
  }

  return response.arrayBuffer();
}

function averageConfidence(
  values: number[]
): number {
  if (values.length === 0) {
    return 0;
  }

  const total = values.reduce(
    (sum, value) => sum + value,
    0
  );

  return Math.round(
    (total / values.length) * 100
  );
}

function preprocessImage(
  image: ImageBitmap
): ImageData {
  const scale = 2;

  const width = Math.round(
    image.width * scale
  );

  const height = Math.round(
    image.height * scale
  );

  const canvas =
    document.createElement("canvas");

  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext(
    "2d",
    {
      willReadFrequently: true,
    }
  );

  if (!context) {
    throw new Error(
      "Could not create the local OCR image processor."
    );
  }

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";

  context.drawImage(
    image,
    0,
    0,
    width,
    height
  );

  const imageData = context.getImageData(
    0,
    0,
    width,
    height
  );

  const pixels = imageData.data;
  const contrast = 1.12;

  for (
    let index = 0;
    index < pixels.length;
    index += 4
  ) {
    const red = pixels[index];
    const green = pixels[index + 1];
    const blue = pixels[index + 2];

    const gray =
      red * 0.299 +
      green * 0.587 +
      blue * 0.114;

    const adjusted = Math.max(
      0,
      Math.min(
        255,
        Math.round(
          (gray - 128) * contrast + 128
        )
      )
    );

    pixels[index] = adjusted;
    pixels[index + 1] = adjusted;
    pixels[index + 2] = adjusted;
    pixels[index + 3] = 255;
  }

  return imageData;
}
export async function recognizeRecipePhotosLocally(
  files: File[],
  onProgress?: (
    pageIndex: number,
    pageCount: number,
    progress: number
  ) => void
): Promise<LocalOcrResult> {
  if (typeof window === "undefined") {
    throw new Error(
      "Local photo recognition must run in a browser."
    );
  }

  if (files.length === 0) {
    throw new Error(
      "Select at least one recipe photo."
    );
  }

  const startedAt = performance.now();

  const wasmPath = supportsFastBuild()
    ? "/tesseract/tesseract-core.wasm"
    : "/tesseract/tesseract-core-fallback.wasm";

  const wasmBinary =
    await loadBinary(wasmPath);

  const ocr = new OCRClient({
    workerURL:
      "/tesseract/tesseract-worker.js",
    wasmBinary,
  });

  const pages: LocalOcrPage[] = [];

  try {
    await ocr.loadModel(
      "/tesseract/eng.traineddata"
    );

    for (
      let index = 0;
      index < files.length;
      index += 1
    ) {
      const file = files[index];
      const pageStartedAt =
        performance.now();

      const image =
        await createImageBitmap(file);

      try {
        const processedImage =
          preprocessImage(image);

        await ocr.loadImage(
          processedImage
        );

        const words =
          await ocr.getTextBoxes(
            "word",
            (progress) => {
              onProgress?.(
                index,
                files.length,
                progress
              );
            }
          );

        const text =
          await ocr.getText();

        const recognizedWords =
          words.filter(
            (word) =>
              word.text.trim().length > 0
          );

        pages.push({
          fileName: file.name,
          text: text.trim(),
          confidence:
            averageConfidence(
              recognizedWords.map(
                (word) =>
                  word.confidence
              )
            ),
          wordCount:
            recognizedWords.length,
          durationMs: Math.round(
            performance.now() -
              pageStartedAt
          ),
        });
      } finally {
        image.close();
        await ocr.clearImage();
      }
    }
  } finally {
    await ocr.destroy();
  }

  const allConfidences =
    pages.flatMap((page) =>
      page.wordCount > 0
        ? Array(page.wordCount).fill(
            page.confidence / 100
          )
        : []
    );

  return {
    pages,
    combinedText: pages
      .map((page) => page.text)
      .filter(Boolean)
      .join("\n\n"),
    confidence:
      averageConfidence(
        allConfidences
      ),
    wordCount: pages.reduce(
      (total, page) =>
        total + page.wordCount,
      0
    ),
    durationMs: Math.round(
      performance.now() - startedAt
    ),
  };
}


