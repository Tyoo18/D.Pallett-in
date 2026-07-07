import React, { useState } from "react";

function App() {
  // [STATE]: Menyimpan url lokal gambar untuk ditampilkan di preview
  const [imageSrc, setImageSrc] = useState("");
  // [STATE]: Menyimpan data palette warna hasil ekstraksi dari Vibrant.js
  const [palette, setPalette] = useState(null);
  // [STATE]: Menyimpan teks output CSS Custom Properties yang siap di-copy
  const [cssOutput, setCssOutput] = useState("");
  // [STATE]: Menandakan status tombol copy untuk micro-interaction UI
  const [copied, setCopied] = useState(false);

  // [HANDLER]: Mengolah file gambar yang di-drop atau di-upload oleh user
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    // [VALIDATE]: Pastikan file beneran dipilih dan tipenya gambar
    if (!file) return;

    // [UTIL]: Membuat local object URL temporer untuk preview gambar di browser
    const objectUrl = URL.createObjectURL(file);
    setImageSrc(objectUrl);
    setPalette(null);
    setCssOutput("");
  };

  // [HANDLER]: Menjalankan ekstraksi warna setelah element <img> sukses memuat file gambar
  const handleImageLoad = (e) => {
    // [VALIDATE]: Pastikan library Vibrant sudah ter-load dengan aman dari CDN global
    if (!window.Vibrant) {
      console.error("Library Vibrant belum siap di global window, bro.");
      return;
    }

    // [FETCH]: Panggil via window.Vibrant untuk bypass bundler esbuild/Vite
    window.Vibrant.from(e.target)
      .getPalette()
      .then((extractedPalette) => {
        setPalette(extractedPalette);
        generateCss(extractedPalette);
      })
      .catch((err) => {
        console.error("Gagal mengekstrak warna, bro:", err);
      });
  };

  // [FORMAT]: Mengonversi object palette Vibrant menjadi string CSS Variables berbentuk kebab-case
  const generateCss = (paletteData) => {
    let cssString = `:root {\n`;
    Object.keys(paletteData).forEach((key) => {
      if (paletteData[key]) {
        // [UTIL]: Mengubah penulisan CamelCase menjadi format kebab-case standar CSS
        const kebabName = key.replace(/([A-Z])/g, "-$1").toLowerCase();
        const hex = paletteData[key].getHex();
        cssString += `  --dp-${kebabName}: ${hex.toUpperCase()};\n`;
      }
    });
    cssString += `}`;
    // [STATE]: Masukkan string CSS final ke dalam state untuk siap ditampilkan
    setCssOutput(cssString);
  };

  // [HANDLER]: Menyalin teks kode CSS Custom Properties langsung ke clipboard user
  const handleCopy = () => {
    // [UTIL]: Menggunakan native navigator clipboard API bawaan browser modern
    navigator.clipboard.writeText(cssOutput).then(() => {
      // [STATE]: Set status copied menjadi true untuk memicu perubahan teks tombol
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="bg-zinc-50 text-zinc-900 min-h-screen flex flex-col justify-between font-sans">
      {/* Header Section */}
      <header className="border-b border-zinc-200 bg-white py-4 px-6 shadow-xs">
        <div className="max-w-5xl mx-auto flex justify-between items-center">
          <h1 className="text-xl font-bold tracking-tight text-zinc-800">
            D.Pallett<span className="text-indigo-600">-in</span>
          </h1>
          <span className="text-xs bg-zinc-100 text-zinc-600 px-2.5 py-1 rounded-full font-medium border border-zinc-200">
            v0.1-react
          </span>
        </div>
      </header>

      {/* Main Dashboard */}
      <main className="max-w-5xl w-full mx-auto p-6 my-auto grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Left Column: Input & Preview */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-xs">
            <h2 className="text-sm font-semibold text-zinc-500 uppercase tracking-wider mb-3">
              1. Upload Image
            </h2>
            <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-zinc-300 rounded-lg cursor-pointer bg-zinc-50 hover:bg-zinc-100/50 transition-colors">
              <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-4">
                <span className="text-2xl mb-2">📸</span>
                <p className="text-sm text-zinc-600 font-medium">
                  Drop your image here, or{" "}
                  <span className="text-indigo-600 underline">browse</span>
                </p>
                <p className="text-xs text-zinc-400 mt-1">
                  PNG or JPG (Processed purely in browser)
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

          {/* Conditional Preview Component */}
          {imageSrc && (
            <div className="bg-white p-4 rounded-xl border border-zinc-200 shadow-xs">
              <h2 className="text-sm font-semibold text-zinc-500 uppercase tracking-wider mb-3">
                Image Preview
              </h2>
              <img
                src={imageSrc}
                alt="Preview"
                className="w-full max-h-64 object-contain rounded-lg bg-zinc-100"
                onLoad={handleImageLoad}
                crossOrigin="anonymous"
              />
            </div>
          )}
        </div>

        {/* Right Column: Output */}
        <div className="space-y-6">
          {/* Swatches Container */}
          <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-xs">
            <h2 className="text-sm font-semibold text-zinc-500 uppercase tracking-wider mb-4">
              2. Aesthetic Palette (Vibrant.js)
            </h2>
            <div className="grid grid-cols-3 gap-3">
              {palette ? (
                Object.keys(palette).map((name) => {
                  if (!palette[name]) return null;
                  const hex = palette[name].getHex();
                  // [RENDER]: Loop data palette untuk menampilkan swatch secara dinamis
                  return (
                    <div
                      key={name}
                      className="flex flex-col items-center p-2 bg-zinc-50 rounded-lg border border-zinc-200 shadow-2xs"
                    >
                      <div
                        className="w-full h-12 rounded-md border border-black/10 shadow-inner mb-2"
                        style={{ backgroundColor: hex }}
                      ></div>
                      <span className="text-[10px] font-bold text-zinc-700 block text-center truncate w-full">
                        {name}
                      </span>
                      <span className="text-[10px] text-zinc-400 font-mono">
                        {hex.toUpperCase()}
                      </span>
                    </div>
                  );
                })
              ) : (
                <p className="text-sm text-zinc-400 col-span-3 text-center py-6">
                  Upload an image to extract colors
                </p>
              )}
            </div>
          </div>

          {/* CSS Output TextArea */}
          <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-xs">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-sm font-semibold text-zinc-500 uppercase tracking-wider">
                3. CSS Custom Properties Output
              </h2>
              {cssOutput && (
                <button
                  onClick={handleCopy}
                  className={`text-xs font-semibold transition-colors ${copied ? "text-green-600" : "text-indigo-600 hover:text-indigo-700"}`}
                >
                  {copied ? "Copied! ✨" : "Copy Code"}
                </button>
              )}
            </div>
            <textarea
              readOnly
              rows="8"
              className="w-full p-3 font-mono text-xs bg-zinc-900 text-zinc-100 rounded-lg border border-zinc-800 resize-none focus:outline-none"
              placeholder="/* CSS Variables will appear here */"
              value={cssOutput}
            ></textarea>
          </div>
        </div>
      </main>

      {/* Footer Section */}
      <footer className="border-t border-zinc-200 bg-white py-4 px-6 text-center text-xs text-zinc-400">
        <p>&copy; 2026 D.Pallett-in. Built for designers.</p>
      </footer>
    </div>
  );
}

export default App;
