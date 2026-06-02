/** 14 operatör hesabı — tek uygulama (KUTU HATTI DOLUM) üzerinden giriş */
export const OPERATORS = [
  { email: "kutu.dolum@meysu.local", machine: "Kutu Dolum", role: "dolum", hat: "KUTU", products: ["330 ML", "500 ML", "250 ML"] },
  { email: "kutu.paketleme@meysu.local", machine: "Kutu Paketleme", role: "paketleme", hat: "KUTU", products: ["330 ML", "500 ML", "250 ML"] },
  { email: "kutu.paletleme@meysu.local", machine: "Kutu Paletleme", role: "paletleme", hat: "KUTU", products: ["330 ML", "500 ML", "250 ML"] },
  { email: "kutu.depal@meysu.local", machine: "Kutu Depal", role: "depal", hat: "KUTU", products: ["330 ML", "500 ML", "250 ML"] },
  { email: "pet.dolum@meysu.local", machine: "Pet Dolum", role: "pet_dolum", hat: "PET", products: ["2.5 LT", "1.5 LT", "1 LT"] },
  { email: "pet.sisirme@meysu.local", machine: "Pet Şişirme", role: "pet_sisirme", hat: "PET", products: ["2.5 LT", "1.5 LT", "1 LT"] },
  { email: "pet.etiketleme@meysu.local", machine: "Pet Etiketleme", role: "pet_etiketleme", hat: "PET", products: ["2.5 LT", "1.5 LT", "1 LT"] },
  { email: "pet.paketleme@meysu.local", machine: "Pet Paketleme", role: "pet_paketleme", hat: "PET", products: ["2.5 LT", "1.5 LT", "1 LT"] },
  { email: "pet.paletleme@meysu.local", machine: "Pet Paletleme", role: "pet_paletleme", hat: "PET", products: ["2.5 LT", "1.5 LT", "1 LT"] },
  { email: "cam.dolum@meysu.local", machine: "Cam Dolum", role: "cam_dolum", hat: "CAM", products: ["250 ML", "500 ML"] },
  { email: "cam.depal@meysu.local", machine: "Cam Depal", role: "cam_depal", hat: "CAM", products: ["250 ML", "500 ML"] },
  { email: "cam.etiket@meysu.local", machine: "Cam Etiket", role: "cam_etiket", hat: "CAM", products: ["250 ML", "500 ML"] },
  { email: "cam.paketleme@meysu.local", machine: "Cam Paketleme", role: "cam_paketleme", hat: "CAM", products: ["250 ML", "500 ML"] },
  { email: "cam.paletleme@meysu.local", machine: "Cam Paletleme", role: "cam_paletleme", hat: "CAM", products: ["250 ML", "500 ML"] },
] as const;

export const ADMIN_USERS = {
  kutu_amiri: "muhammed.conger@meysu.local",
  enerji_muduru: "enerji.muduru@meysu.local",
  admin: "enes@meysu.local",
  uretim_muduru: "uretim.muduru@meysu.local",
} as const;
