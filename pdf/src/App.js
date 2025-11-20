// src/App.js
import React, { useState } from "react";
import { PDFDocument } from "pdf-lib";
import "./App.css";

function App() {
  const [fileOne, setFileOne] = useState(null);
  const [fileTwo, setFileTwo] = useState(null);
  const [merging, setMerging] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = (setter) => (event) => {
    const file = event.target.files[0] || null;

    if (file && file.type !== "application/pdf") {
      setError("File harus berformat PDF (.pdf)");
      setter(null);
      return;
    }

    setError("");
    setter(file);
  };

  const handleMerge = async () => {
    if (!fileOne || !fileTwo || merging) return;

    setMerging(true);
    setError("");

    try {
      // Baca kedua file sebagai ArrayBuffer
      const [buffer1, buffer2] = await Promise.all([
        fileOne.arrayBuffer(),
        fileTwo.arrayBuffer(),
      ]);

      // Load PDF
      const pdf1 = await PDFDocument.load(buffer1);
      const pdf2 = await PDFDocument.load(buffer2);

      // Buat PDF baru
      const mergedPdf = await PDFDocument.create();

      // Helper untuk copy semua halaman dari 1 dokumen
      const appendAllPages = async (sourcePdf) => {
        const pageIndices = sourcePdf.getPageIndices(); // [0,1,2,...]
        const copiedPages = await mergedPdf.copyPages(sourcePdf, pageIndices);
        copiedPages.forEach((page) => mergedPdf.addPage(page));
      };

      await appendAllPages(pdf1);
      await appendAllPages(pdf2);

      // Simpan sebagai byte array
      const mergedBytes = await mergedPdf.save();

      // Buat blob & trigger download
      const blob = new Blob([mergedBytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `merged-${Date.now()}.pdf`; // nama file hasil gabungan
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      setError("Terjadi kesalahan saat menggabungkan PDF. Coba lagi.");
    } finally {
      setMerging(false);
    }
  };

  const canMerge = !!fileOne && !!fileTwo && !merging;

  return (
    <div className="app-root">
      <div className="card">
        <h1>PDF Combiner</h1>
        <p className="subtitle">
          Pilih dua file PDF, lalu gabungkan menjadi satu file.
        </p>

        <div className="input-group">
          <label>PDF Pertama</label>
          <input
            type="file"
            accept="application/pdf"
            onChange={handleFileChange(setFileOne)}
          />
          {fileOne && <span className="filename">{fileOne.name}</span>}
        </div>

        <div className="input-group">
          <label>PDF Kedua</label>
          <input
            type="file"
            accept="application/pdf"
            onChange={handleFileChange(setFileTwo)}
          />
          {fileTwo && <span className="filename">{fileTwo.name}</span>}
        </div>

        {error && <div className="error-message">{error}</div>}

        <button
          className="merge-button"
          onClick={handleMerge}
          disabled={!canMerge}
        >
          {merging ? "Menggabungkan..." : "Gabungkan & Download"}
        </button>
      </div>

      <footer className="footer">
        <span>Simple PDF Combiner</span>
      </footer>
    </div>
  );
}

export default App;
