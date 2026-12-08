"use client";

import { useState } from "react";

export default function ImportPhotosPage() {
  const [files, setFiles] = useState<FileList | null>(null);

  return (
    <main className="mx-auto max-w-4xl px-8 py-12 text-white">

      <div className="mb-10 rounded-3xl border border-zinc-800 bg-gradient-to-br from-orange-950/20 via-zinc-900 to-black p-12">

        <p className="mb-2 text-orange-400 uppercase tracking-[0.3em]">
          Recipe Import
        </p>

        <h1 className="text-6xl font-bold">
          Upload Photos
        </h1>

      </div>

      <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-8">

        <input
          type="file"
          multiple
          accept="image/*"
          onChange={(e) =>
            setFiles(e.target.files)
          }
          className="mb-6 block"
        />

        <p className="text-zinc-400">
          Supports:
        </p>

        <ul className="mt-4 list-disc pl-6 text-zinc-400">
          <li>Cookbook pages</li>
          <li>Recipe screenshots</li>
          <li>Recipe cards</li>
          <li>Handwritten recipes</li>
          <li>Multiple photos</li>
        </ul>

        {files && (
          <p className="mt-8 text-orange-400">
            {files.length} file(s) selected.
          </p>
        )}

      </div>

    </main>
  );
}