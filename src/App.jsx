// [INIT]: React hooks untuk mengelola state koordinat, referensi elemen, dan status kuncian workspace
import React, { useState, useRef } from "react";
// [INIT]: Komponen ReactCrop untuk memicu interaksi box-selection yang bisa di-resize
import ReactCrop from "react-image-crop";
// [STYLE]: Import stylesheet dasar dari library react-image-crop
import "react-image-crop/dist/ReactCrop.css";

function App() {
  // [STATE]: Menyimpan object URL dari gambar yang di-upload oleh user
  const [imageSrc, setImageSrc] = useState("");
  // [STATE]: Menampung hasil olahan palet warna dari Vibrant.js
  const [palette, setPalette] = useState(null);
  // [STATE]: Menyimpan string kode variabel CSS untuk siap di-copy
  const [cssOutput, setCssOutput] = useState("");
  const [copied, setCopied] = useState(false);

  // [STATE]: Flag pengunci interaksi sekaligus pemicu efek collapse/expand area preview
  const [isLocked, setIsLocked] = useState(false);

  // [STATE]: State koordinat box crop awal (menggunakan unit piksel agar presisi di mobile)
  const [crop, setCrop] = useState({
    unit: "px",
    x: 0,
    y: 0,
    width: 200,
    height: 200,
    aspect: 1,
  });
  // [STATE]: Menyimpan data piksel final setelah user selesai mengubah posisi/ukuran crop
  const [completedCrop, setCompletedCrop] = useState(null);

  // [INIT]: Referensi memori untuk memegang elemen DOM gambar asli demi kalkulasi canvas
  const imageRef = useRef(null);
  // [INIT]: Referensi elemen card workspace preview untuk memicu fitur auto-scroll centering
  const workspaceRef = useRef(null);

  // [HANDLER]: Mengatur file gambar baru masuk dan membersihkan seluruh state workspace ke kondisi awal
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    setImageSrc(objectUrl);

    setPalette(null);
    setCssOutput("");
    setIsLocked(false);
    setCompletedCrop(null);
  };

  // [CALC]: Menghitung dynamic 1:1 center crop berbasis piksel nyata saat gambar selesai dimuat di layar
  const onImageLoad = (e) => {
    imageRef.current = e.currentTarget;
    const { width, height } = e.currentTarget;

    // Menghitung ukuran kotak proporsional (60% dari sisi terpendek gambar)
    const cropSize = Math.min(width, height) * 0.6;
    const startX = (width - cropSize) / 2;
    const startY = (height - cropSize) / 2;

    const initialPixelCrop = {
      unit: "px",
      x: startX,
      y: startY,
      width: cropSize,
      height: cropSize,
      aspect: 1,
    };

    setCrop(initialPixelCrop);
    setCompletedCrop(initialPixelCrop);

    // [HANDLER]: Otomatis menggulirkan layar agar posisi workspace preview berada tepat di tengah viewport mobile
    setTimeout(() => {
      if (workspaceRef.current) {
        workspaceRef.current.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }
    }, 100);
  };

  // [FETCH]: Mengambil spektrum warna dari elemen gambar hasil crop menggunakan bantuan Vibrant.js
  const extractColors = (imgElement) => {
    if (!window.Vibrant) {
      console.error("Library Vibrant belum terdeteksi di global window.");
      return;
    }

    window.Vibrant.from(imgElement)
      .getPalette()
      .then((extractedPalette) => {
        setPalette(extractedPalette);
        generateCss(extractedPalette);
      })
      .catch((err) =>
        console.error("Gagal mengekstrak warna dari area seleksi:", err),
      );
  };

  // [UTIL]: Memotong area piksel gambar secara asinkronus menggunakan HTML5 Canvas
  const handleExtractFromSelection = () => {
    try {
      const image = imageRef.current;
      // [VALIDATE]: Pastikan elemen gambar dan koordinat crop final sudah tervalidasi lengkap
      if (
        !image ||
        !completedCrop ||
        !completedCrop.width ||
        !completedCrop.height
      ) {
        if (image) extractColors(image);
        return;
      }

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      const scaleX = image.naturalWidth / image.width;
      const scaleY = image.naturalHeight / image.height;

      canvas.width = completedCrop.width * scaleX;
      canvas.height = completedCrop.height * scaleY;

      ctx.drawImage(
        image,
        completedCrop.x * scaleX,
        completedCrop.y * scaleY,
        completedCrop.width * scaleX,
        completedCrop.height * scaleY,
        0,
        0,
        completedCrop.width * scaleX,
        completedCrop.height * scaleY,
      );

      const tempImg = new Image();
      tempImg.src = canvas.toDataURL("image/jpeg");
      tempImg.onload = () => extractColors(tempImg);
    } catch (e) {
      console.error("Gagal melakukan kalkulasi pemotongan piksel gambar:", e);
    }
  };

  // [FORMAT]: Mengonversi data palet warna menjadi teks format CSS Custom Properties standar root
  const generateCss = (paletteData) => {
    let cssString = `:root {\n`;
    Object.keys(paletteData).forEach((key) => {
      if (paletteData[key]) {
        const kebabName = key.replace(/([A-Z])/g, "-$1").toLowerCase();
        const hex = paletteData[key].getHex();
        cssString += `  --dp-${kebabName}: ${hex.toUpperCase()};\n`;
      }
    });
    cssString += `}`;
    setCssOutput(cssString);
  };

  // [HANDLER]: Menyalin kode CSS yang dihasilkan langsung ke clipboard perangkat
  const handleCopy = () => {
    navigator.clipboard.writeText(cssOutput).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="bg-zinc-50 text-zinc-900 min-h-screen flex flex-col justify-between font-sans antialiased">
      {/* [STYLE]: Overriding CSS bawaan untuk membuat kustom crop box solid & siku rounded super rapat */}
      <style>{`
        .ReactCrop {
          width: 100%;
          display: flex;
          justify-content: center;
          background-color: #09090b;
          border-radius: 8px;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        /* Merombak border box menjadi solid putih bersih tanpa garis putus-putus */
        .ReactCrop__crop-selection {
          border: 1.5px solid #ffffff !important;
          box-shadow: 0 0 0 9999px rgba(9, 9, 11, 0.6) !important;
          outline: none !important;
        }

        /* Mematikan style tombol penarik bawaan agar bisa kita ganti dengan gaya minimalis */
        .ReactCrop__drag-handle {
          background-color: transparent !important;
          border: none !important;
          width: 16px !important;
          height: 16px !important;
        }
        
        /* Membuat aksen siku tebal dengan ukuran border-box yang presisi meluk ujung border */
        .ReactCrop__drag-handle::after {
          content: '';
          position: absolute;
          width: 12px;
          height: 12px;
          border: 3.5px solid #ffffff;
          box-sizing: border-box;
        }
        
        /* Penyesuaian offset super rapat (hug) menempel pas di sudut terluar kotak crop */
        .ReactCrop__drag-handle.ord-nw::after { border-right: none; border-bottom: none; border-top-left-radius: 4px; top: 2px; left: 2px; }
        .ReactCrop__drag-handle.ord-ne::after { border-left: none; border-bottom: none; border-top-right-radius: 4px; top: 2px; right: 2px; }
        .ReactCrop__drag-handle.ord-sw::after { border-right: none; border-top: none; border-bottom-left-radius: 4px; bottom: 2px; left: 2px; }
        .ReactCrop__drag-handle.ord-se::after { border-left: none; border-top: none; border-bottom-right-radius: 4px; bottom: 2px; right: 2px; }

        /* Menyembunyikan garis bantu internal bawaan library */
        .ReactCrop__rule-of-thirds-hz, .ReactCrop__rule-of-thirds-vt,
        .ReactCrop__drag-bar {
          display: none !important;
        }
      `}</style>

      {/* Header */}
      <header className="border-b border-zinc-200 bg-white py-4 px-6">
        <div className="max-w-5xl mx-auto flex justify-between items-center">
          <h1 className="text-lg font-bold tracking-tight text-zinc-800">
            D.Pallett<span className="text-zinc-500 font-medium">-in</span>
          </h1>
          <span className="text-[11px] bg-zinc-100 text-zinc-600 px-2.5 py-0.5 rounded-md border border-zinc-200 font-medium">
            v0.6-stable
          </span>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="max-w-5xl w-full mx-auto p-6 my-auto grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Kolom Kiri */}
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-2xs">
            <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-3">
              1. Upload Image
            </h2>
            <label className="flex flex-col items-center justify-center w-full h-24 border border-dashed border-zinc-300 rounded-lg cursor-pointer bg-zinc-50 hover:bg-zinc-100/70 transition-colors">
              <div className="text-center px-4">
                <p className="text-sm text-zinc-600 font-medium">
                  Select or drag new image
                </p>
              </div>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageChange}
              />
            </label>
          </div>

          {/* Workspace Area dengan Hook Ref Auto-Scroll */}
          {imageSrc && (
            <div
              ref={workspaceRef}
              className="bg-white p-5 rounded-xl border border-zinc-200 shadow-2xs space-y-4 transition-all duration-300"
            >
              {/* Header Workspace Preview - Bersih dari Emoji */}
              <div className="flex justify-between items-center border-b border-zinc-100 pb-3">
                <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                  Workspace Preview
                </h2>
                <button
                  onClick={() => setIsLocked(!isLocked)}
                  className={`text-[11px] font-bold px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                    isLocked
                      ? "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                      : "bg-zinc-900 text-white border-zinc-800 hover:bg-zinc-800"
                  }`}
                >
                  {isLocked ? "Unlock & Edit" : "Lock & Collapse"}
                </button>
              </div>

              {/* Membekukan total area kontainer lewat pointer-events-none saat status locked */}
              <div className="space-y-4">
                <div
                  className={`w-full flex justify-center bg-zinc-950 rounded-lg overflow-hidden p-2 transition-all duration-300 ${
                    isLocked
                      ? "max-h-28 opacity-60 pointer-events-none"
                      : "h-auto max-h-[70vh]"
                  }`}
                >
                  {/* Memaksa prop aspect={1} agar box crop murni terkunci persegi 1:1 di mobile */}
                  <ReactCrop
                    crop={crop}
                    onChange={(c) => setCrop(c)}
                    onComplete={(c) => setCompletedCrop(c)}
                    aspect={1}
                  >
                    <img
                      src={imageSrc}
                      alt="Source"
                      onLoad={onImageLoad}
                      className="w-full h-auto block object-contain max-h-[60vh]"
                      crossOrigin="anonymous"
                    />
                  </ReactCrop>
                </div>

                {/* Tombol Ekstraksi Warna */}
                <button
                  onClick={handleExtractFromSelection}
                  className="w-full bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold py-3 px-4 rounded-lg transition-colors cursor-pointer text-center shadow-xs"
                >
                  Extract Palette From Selection
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Kolom Kanan */}
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-2xs">
            <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-4">
              2. Aesthetic Palette (Vibrant.js)
            </h2>
            <div className="grid grid-cols-3 gap-3">
              {palette ? (
                Object.keys(palette).map((name) => {
                  if (!palette[name]) return null;
                  const hex = palette[name].getHex();
                  return (
                    <div
                      key={name}
                      className="flex flex-col items-center p-2 bg-zinc-50 rounded-lg border border-zinc-200 shadow-3xs"
                    >
                      <div
                        className="w-full h-12 rounded-md border border-black/5 shadow-xs mb-2"
                        style={{ backgroundColor: hex }}
                      ></div>
                      <span className="text-[10px] font-bold text-zinc-600 block text-center truncate w-full">
                        {name}
                      </span>
                      <span className="text-[10px] text-zinc-400 font-mono tracking-tight">
                        {hex.toUpperCase()}
                      </span>
                    </div>
                  );
                })
              ) : (
                <p className="text-xs text-zinc-400 col-span-3 text-center py-12">
                  Adjust selection, hit lock to collapse, then extract
                </p>
              )}
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-2xs">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                3. CSS Custom Properties Output
              </h2>
              {cssOutput && (
                <button
                  onClick={handleCopy}
                  className={`text-xs font-semibold transition-colors ${copied ? "text-zinc-400" : "text-zinc-600 hover:text-zinc-900"}`}
                >
                  {copied ? "Copied" : "Copy Code"}
                </button>
              )}
            </div>
            <textarea
              readOnly
              rows="6"
              className="w-full p-3 font-mono text-xs bg-zinc-900 text-zinc-100 rounded-lg border border-zinc-800 resize-none focus:outline-none"
              placeholder="/* Variables code output */"
              value={cssOutput}
            ></textarea>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-200 bg-white py-4 px-6 text-center text-xs text-zinc-400">
        <p>&copy; 2026 D.Pallett-in. Built for designers.</p>
      </footer>
    </div>
  );
}

export default App;
