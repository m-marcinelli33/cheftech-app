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
  rotation: number;
  orientationConfidence: number;
  imageWidth: number;
  imageHeight: number;
  lineCount: number;
  marginOcrText?: string;
  lineBoxes: { left: number; top: number; right: number; bottom: number }[];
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

export async function recognizeRecipePhotosLocally(
  files: File[],
  onProgress?: (
    pageIndex: number,
    pageCount: number,
    progress: number
  ) => void,
  cropLeftPixels: number = 0,
  enableMarginOcr: boolean = false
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
        const crop = Number.isFinite(cropLeftPixels) ? Math.max(0, Math.min(Math.floor(cropLeftPixels), image.width - 1)) : 0;
        const croppedImage = crop > 0 ? await createImageBitmap(image, crop, 0, image.width - crop, image.height) : image;
        try {
          await ocr.loadImage(croppedImage);

        const orientation =
          await ocr.getOrientation();

        const lineBoxes = await ocr.getBoundingBoxes("line");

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
          imageWidth: image.width,
          imageHeight: image.height,
          lineCount: lineBoxes.length,
          lineBoxes: lineBoxes.map((box) => ({ left: box.rect.left + crop, top: box.rect.top, right: box.rect.right + crop, bottom: box.rect.bottom })),
          rotation: orientation.rotation,
          orientationConfidence:
            orientation.confidence,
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
        if (enableMarginOcr) {
          const marginWidth = Math.min(700, image.width);
          const marginImage = await createImageBitmap(image, 0, 0, marginWidth, image.height);
          try {
            await ocr.clearImage();
            await ocr.loadImage(marginImage);
            const marginText = await ocr.getText();
            pages[pages.length - 1].marginOcrText = marginText.trim();
          } finally {
            marginImage.close();
          }
        }
      } finally {
          if (croppedImage !== image) croppedImage.close();
        }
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


