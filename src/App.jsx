// [INIT]: React dan hook bawaan untuk manajemen state dan memoisasi callback
import React, { useState, useCallback } from "react";
// [INIT]: Komponen Cropper modern untuk handle interaksi potong gambar
import Cropper from "react-easy-crop";

function App() {
  // [STATE]: Menyimpan object URL gambar mentah atau hasil potongan terbaru
  const [imageSrc, setImageSrc] = useState("");
  // [STATE]: Menampung data palette warna hasil ekstraksi Vibrant.js
  const [palette, setPalette] = useState(null);
  // [STATE]: Menyimpan string kode CSS Custom Properties untuk diekspor
  const [cssOutput, setCssOutput] = useState("");
  // [STATE]: Status feedback indikator ketika kode berhasil disalin
  const [copied, setCopied] = useState(false);

  // [STATE]: Status penanda apakah editor crop sedang aktif di layar
  const [isCropping, setIsCropping] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  // [STATE]: Menyimpan koordinat pixel (x, y, width, height) hasil seleksi user
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  // [STATE]: Penanda jika proses ekstraksi warna minimal sudah berjalan sekali
  const [hasGenerated, setHasGenerated] = useState(false);

  // [HANDLER]: Mengelola file gambar baru dari local storage user
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // [UTIL]: Mengubah file mentah menjadi temporary Object URL string
    const objectUrl = URL.createObjectURL(file);
    setImageSrc(objectUrl);

    // [STATE]: Reset seluruh state workspace ke kondisi awal
    setPalette(null);
    setCssOutput("");
    setIsCropping(false);
    setHasGenerated(false);
  };

  // [FETCH]: Mengirim elemen gambar ke engine Vibrant.js untuk diekstraksi warnanya
  const extractColors = (imgElement) => {
    // [VALIDATE]: Pastikan skrip library Vibrant di index.html sudah siap diakses
    if (!window.Vibrant) {
      console.error("Library Vibrant belum termuat di global window.");
      return;
    }

    window.Vibrant.from(imgElement)
      .getPalette()
      .then((extractedPalette) => {
        // [STATE]: Pasok hasil ekstraksi ke state agar komponen UI diperbarui
        setPalette(extractedPalette);
        generateCss(extractedPalette);
        setHasGenerated(true);
        setIsCropping(false);
      })
      .catch((err) =>
        console.error("Gagal mendeteksi spektrum warna gambar:", err),
      );
  };

  // [HANDLER]: Eksekusi penangkapan warna langsung dari gambar original murni
  const handleDirectGenerate = () => {
    const img = document.getElementById("targetImage");
    if (img) extractColors(img);
  };

  // [HANDLER]: Callback otomatis saat user mengubah area seleksi kotak crop
  const onCropComplete = useCallback(
    (croppedArea, currentCroppedAreaPixels) => {
      setCroppedAreaPixels(currentCroppedAreaPixels);
    },
    [],
  );

  // [UTIL]: Memproses pemotongan gambar secara asinkronus menggunakan HTML5 Canvas
  const createCroppedImage = async () => {
    try {
      // [VALIDATE]: Pastikan koordinat area potong sudah terisi dengan benar
      if (!croppedAreaPixels || !imageSrc) return;

      // [INIT]: Membuat instance gambar baru langsung di memori untuk bypass siklus DOM React
      const image = new Image();
      image.src = imageSrc;

      // [HANDLER]: Tunggu hingga file gambar di memori sukses ter-load penuh
      image.onload = () => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");

        // [CALC]: Atur dimensi canvas internal tepat sewarna dengan ukuran area potong
        canvas.width = croppedAreaPixels.width;
        canvas.height = croppedAreaPixels.height;

        // [CALC]: Duplikat potongan pixel spesifik dari gambar asli ke dalam canvas
        ctx.drawImage(
          image,
          croppedAreaPixels.x,
          croppedAreaPixels.y,
          croppedAreaPixels.width,
          croppedAreaPixels.height,
          0,
          0,
          croppedAreaPixels.width,
          croppedAreaPixels.height,
        );

        // [UTIL]: Konversi gambar di dalam canvas menjadi string format base64
        const croppedDataUrl = canvas.toDataURL("image/jpeg");
        setImageSrc(croppedDataUrl);

        // [INIT]: Buat temporary image object baru khusus untuk dilempar ke engine warna
        const tempImg = new Image();
        tempImg.src = croppedDataUrl;
        tempImg.onload = () => extractColors(tempImg);
      };
    } catch (e) {
      console.error("Gagal memproses pemotongan pixel gambar:", e);
    }
  };

  // [FORMAT]: Memetakan object palette warna menjadi skema teks variabel CSS
  const generateCss = (paletteData) => {
    let cssString = `:root {\n`;
    Object.keys(paletteData).forEach((key) => {
      if (paletteData[key]) {
        // [UTIL]: Mengubah format CamelCase properti menjadi format kebab-case standar CSS
        const kebabName = key.replace(/([A-Z])/g, "-$1").toLowerCase();
        const hex = paletteData[key].getHex();
        cssString += `  --dp-${kebabName}: ${hex.toUpperCase()};\n`;
      }
    });
    cssString += `}`;
    setCssOutput(cssString);
  };

  // [HANDLER]: Menyalin string kode output ke dalam clipboard internal sistem operasi
  const handleCopy = () => {
    navigator.clipboard.writeText(cssOutput).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="bg-zinc-50 text-zinc-900 min-h-screen flex flex-col justify-between font-sans antialiased">
      {/* [STYLE]: Modifikasi kosmetik kotak crop dengan siku sudut tebal 6px dan tanpa grid tengah */}
      <style>{`
        .custom-crop-container {
          box-shadow: 0 0 0 9999px rgba(9, 9, 11, 0.7) !important;
          border: none !important;
          background:
            linear-gradient(to right, #ffffff 6px, transparent 6px) top left,
            linear-gradient(to bottom, #ffffff 6px, transparent 6px) top left,
            linear-gradient(to left, #ffffff 6px, transparent 6px) top right,
            linear-gradient(to bottom, #ffffff 6px, transparent 6px) top right,
            linear-gradient(to right, #ffffff 6px, transparent 6px) bottom left,
            linear-gradient(to top, #ffffff 6px, transparent 6px) bottom left,
            linear-gradient(to left, #ffffff 6px, transparent 6px) bottom right,
            linear-gradient(to top, #ffffff 6px, transparent 6px) bottom right;
          background-size: 24px 24px;
          background-repeat: no-repeat;
        }
      `}</style>

      {/* Header Aplikasi */}
      <header className="border-b border-zinc-200 bg-white py-4 px-6">
        <div className="max-w-5xl mx-auto flex justify-between items-center">
          <h1 className="text-lg font-bold tracking-tight text-zinc-800">
            D.Pallett<span className="text-zinc-500 font-medium">-in</span>
          </h1>
          <span className="text-[11px] bg-zinc-100 text-zinc-600 px-2.5 py-0.5 rounded-md border border-zinc-200 font-medium">
            v0.2-clean
          </span>
        </div>
      </header>

      {/* Main Panel Area */}
      <main className="max-w-5xl w-full mx-auto p-6 my-auto grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Sisi Kiri: Manajemen File dan Modul Modifikasi Gambar */}
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-2xs">
            <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-3">
              1. Upload Image
            </h2>
            <label className="flex flex-col items-center justify-center w-full h-28 border border-dashed border-zinc-300 rounded-lg cursor-pointer bg-zinc-50 hover:bg-zinc-100/70 transition-colors">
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

          {/* Dinamis Workspace Preview */}
          {imageSrc && (
            <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-2xs space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                  Workspace Preview
                </h2>
                {!hasGenerated && !isCropping && (
                  <span className="text-[10px] text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded border border-zinc-200 font-medium">
                    Ready
                  </span>
                )}
              </div>

              {/* [RENDER]: Mode Editor Pemotong Siku Aktif */}
              {isCropping ? (
                <div className="space-y-4">
                  <div className="relative w-full h-96 bg-zinc-950 rounded-lg overflow-hidden">
                    <Cropper
                      image={imageSrc}
                      crop={crop}
                      zoom={zoom}
                      aspect={undefined}
                      showGrid={false}
                      cropAreaClassName="custom-crop-container"
                      onCropChange={setCrop}
                      onCropComplete={onCropComplete}
                      onZoomChange={setZoom}
                    />
                  </div>
                  {/* Slider Pembesar Area */}
                  <div className="flex items-center space-x-3 bg-zinc-50 p-3 rounded-lg border border-zinc-200">
                    <span className="text-xs text-zinc-500 font-medium">
                      Zoom
                    </span>
                    <input
                      type="range"
                      min={1}
                      max={3}
                      step={0.1}
                      value={zoom}
                      onChange={(e) => setZoom(Number(e.target.value))}
                      className="w-full accent-zinc-800 h-1 bg-zinc-200 rounded-lg cursor-pointer"
                    />
                  </div>
                  <div className="flex space-x-3">
                    <button
                      onClick={createCroppedImage}
                      className="flex-1 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold py-2.5 px-4 rounded-lg transition-colors cursor-pointer"
                    >
                      Apply Crop & Generate
                    </button>
                    <button
                      onClick={() => setIsCropping(false)}
                      className="bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-semibold py-2.5 px-4 rounded-lg transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                /* [RENDER]: Mode Menu Opsi Awal */
                <div className="space-y-4">
                  <img
                    id="targetImage"
                    src={imageSrc}
                    alt="Target"
                    className="w-full max-h-96 object-contain rounded-lg bg-zinc-50 border border-zinc-100"
                    crossOrigin="anonymous"
                  />

                  {!hasGenerated && (
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <button
                        onClick={handleDirectGenerate}
                        className="bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold py-2.5 px-4 rounded-lg transition-colors text-center cursor-pointer"
                      >
                        Direct Generate
                      </button>
                      <button
                        onClick={() => setIsCropping(true)}
                        className="bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-semibold py-2.5 px-4 rounded-lg border border-zinc-300 transition-colors text-center cursor-pointer"
                      >
                        Crop Area First
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sisi Kanan: Hasil Spektrum Palet dan Kode CSS */}
        <div className="space-y-6">
          {/* Visualisasi Kartu Swatch Warna */}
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
                  Select an action on the left workspace
                </p>
              )}
            </div>
          </div>

          {/* Output Variabel Kode CSS */}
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

      {/* Footer Hak Cipta */}
      <footer className="border-t border-zinc-200 bg-white py-4 px-6 text-center text-xs text-zinc-400">
        <p>&copy; 2026 D.Pallett-in. Built for designers.</p>
      </footer>
    </div>
  );
}

export default App;
