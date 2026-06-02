"use client";

export default function CamHattiPage() {
  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-xl shadow p-6 border-l-4 border-orange-500">
        <h2 className="text-2xl font-black text-gray-800">CAM HATTI</h2>
        <p className="text-gray-500 mt-1">Yakında eklenecek</p>
      </div>
      <div className="mt-6 bg-orange-50 border-2 border-dashed border-orange-300 rounded-xl p-12 text-center">
        <p className="text-4xl mb-3">🚧</p>
        <p className="font-black text-orange-600 text-xl">Yapım Aşamasında</p>
        <p className="text-orange-500 mt-2">Cam hattı verileri yakında buraya eklenecek</p>
      </div>
    </div>
  );
}