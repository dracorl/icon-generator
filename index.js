import puppeteer from "puppeteer";
import path from "path";
import fs from "fs";

// Parametreleri al
const SELECTED_PLATFORM = process.env.PLATFORM || "ios";
const IMAGE_PATH = process.env.IMAGE_PATH || "./ikon.png";

// Platforma göre selectorları belirle
let PLATFORM, IMAGE_TAB, FILE_INPUT;

if (SELECTED_PLATFORM === "android") {
  PLATFORM = 'input[type="radio"][name="module-picker"][value="android"]';
  IMAGE_TAB = "#prop-android-fgType > label:nth-child(3) > input[type=radio]";
  FILE_INPUT = "#prop-android-fgImage";
} else {
  PLATFORM = 'input[type="radio"][name="module-picker"][value="ios"]';
  IMAGE_TAB = "#prop-ios-fgType > label:nth-child(3) > input[type=radio]";
  FILE_INPUT = "#prop-ios-fgImage";
}

const DOWNLOAD = 'button[aria-label="Download"]';
const URL = "https://icon.kitchen";

async function runAutomation() {
  // Docker'da çalışırken headless mod ve gerekli argümanlar
  const browser = await puppeteer.launch({
    headless: true,
    executablePath: "/usr/bin/google-chrome",
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-web-security",
      "--disable-features=VizDisplayCompositor",
    ],
  });

  try {
    const page = await browser.newPage();

    // Download ayarı
    const client = await page.target().createCDPSession();
    await client.send("Page.setDownloadBehavior", {
      behavior: "allow",
      downloadPath: "/app/output",
    });

    // Web sitesine git
    await page.goto(URL, {
      waitUntil: "networkidle0",
    });

    // Dosya yolunu kontrol et
    const imagePath = path.resolve(IMAGE_PATH);
    if (!fs.existsSync(imagePath)) {
      throw new Error(`Dosya bulunamadı: ${imagePath}`);
    }

    console.log("Platform seçiliyor:", SELECTED_PLATFORM);
    await page.waitForSelector(PLATFORM, { visible: true, timeout: 10000 });
    await page.click(PLATFORM);
    await new Promise((resolve) => setTimeout(resolve, 1000));

    console.log("Resim sekmesine geçiliyor...");
    await page.waitForSelector(IMAGE_TAB, { visible: true, timeout: 10000 });

    await page.evaluate((selector) => {
      const radio = document.querySelector(selector);
      if (radio) {
        radio.click();
      }
    }, IMAGE_TAB);

    await new Promise((resolve) => setTimeout(resolve, 1000));

    console.log("Dosya inputu bekleniyor...");
    await page.waitForSelector(FILE_INPUT, { visible: true, timeout: 10000 });
    const fileInput = await page.$(FILE_INPUT);
    await new Promise((resolve) => setTimeout(resolve, 1000));

    console.log("Dosya yükleniyor...");
    await fileInput.uploadFile(imagePath);
    await new Promise((resolve) => setTimeout(resolve, 3000));

    console.log("Download butonu bekleniyor...");
    await page.waitForSelector(DOWNLOAD, { visible: true, timeout: 10000 });
    await page.click(DOWNLOAD);

    console.log("İndirme işlemi bekleniyor...");
    await new Promise((resolve) => setTimeout(resolve, 5000));

    console.log("İndirme işlemi tamamlandı");
  } catch (error) {
    console.error("Hata oluştu:", error);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

// Parametre kontrolü
if (!SELECTED_PLATFORM || !IMAGE_PATH) {
  console.error(
    "Lütfen PLATFORM ve IMAGE_PATH environment variables ayarlayın"
  );
  process.exit(1);
}

if (!["ios", "android"].includes(SELECTED_PLATFORM)) {
  console.error("PLATFORM sadece 'ios' veya 'android' olabilir");
  process.exit(1);
}

runAutomation();
