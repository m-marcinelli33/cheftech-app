declare module "tesseract-wasm" {
  export type TextItem = {
    rect: {
      left: number;
      top: number;
      right: number;
      bottom: number;
    };
    flags: number;
    confidence: number;
    text: string;
  };

  export type TextUnit = "line" | "word";

  export type ProgressListener = (
    progress: number
  ) => void;

  export type OCRClientInit = {
    createWorker?: (
      url: string
    ) => Worker;
    wasmBinary?:
      | Uint8Array
      | ArrayBuffer;
    workerURL?: string;
  };

  export class OCRClient {
    constructor(
      options?: OCRClientInit
    );

    destroy(): Promise<void>;

    loadModel(
      model: string | ArrayBuffer
    ): Promise<void>;

    loadImage(
      image:
        | ImageBitmap
        | ImageData
    ): Promise<void>;

    clearImage(): Promise<void>;

    getOrientation(): Promise<{
      rotation: number;
      confidence: number;
    }>;

    getBoundingBoxes(
      unit: TextUnit
    ): Promise<{
      rect: {
        left: number;
        top: number;
        right: number;
        bottom: number;
      };
      flags: number;
    }[]>;
    getTextBoxes(
      unit: TextUnit,
      onProgress?: ProgressListener
    ): Promise<TextItem[]>;

    getText(
      onProgress?: ProgressListener
    ): Promise<string>;
  }

  export function supportsFastBuild(): boolean;
}
