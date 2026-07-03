import { Jimp } from 'jimp';
import fs from 'fs';
import path from 'path';

const sourceImgPath = './src/assets/images/stammercure_logo_1783077371363.jpg';

const mipmaps = [
  { dir: 'mipmap-mdpi', size: 48 },
  { dir: 'mipmap-hdpi', size: 72 },
  { dir: 'mipmap-xhdpi', size: 96 },
  { dir: 'mipmap-xxhdpi', size: 144 },
  { dir: 'mipmap-xxxhdpi', size: 192 },
];

async function generateIcons() {
  console.log('Reading source image from:', sourceImgPath);
  if (!fs.existsSync(sourceImgPath)) {
    throw new Error('Source image does not exist! Please check path.');
  }

  const image = await Jimp.read(sourceImgPath);
  
  for (const m of mipmaps) {
    const resDir = path.join('android/app/src/main/res', m.dir);
    if (!fs.existsSync(resDir)) {
      fs.mkdirSync(resDir, { recursive: true });
    }
    
    // Create standard square launcher icon (PNG)
    const mainIconPath = path.join(resDir, 'ic_launcher.png');
    const mainImg = image.clone().resize({ w: m.size, h: m.size });
    await mainImg.write(mainIconPath);
    console.log(`Created ${mainIconPath}`);

    // Create round launcher icon (PNG)
    const roundIconPath = path.join(resDir, 'ic_launcher_round.png');
    const roundImg = image.clone().resize({ w: m.size, h: m.size });
    await roundImg.write(roundIconPath);
    console.log(`Created ${roundIconPath}`);
    
    // Create adaptive foreground (PNG) with padding to fit in safe-zone
    const bgWhite = image.clone().resize({ w: 1, h: 1 }).resize({ w: m.size, h: m.size });
    const logoSize = Math.round(m.size * 0.65);
    const foreImg = image.clone().resize({ w: logoSize, h: logoSize });
    const offset = Math.round((m.size - logoSize) / 2);
    bgWhite.composite(foreImg, offset, offset);

    const foreIconPath = path.join(resDir, 'ic_launcher_foreground.png');
    await bgWhite.write(foreIconPath);
    console.log(`Created ${foreIconPath}`);
  }
  
  console.log('Successfully updated all Android launcher icons!');
}

generateIcons().catch(err => {
  console.error('Error generating icons:', err);
  process.exit(1);
});
