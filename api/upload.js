import { v2 as cloudinary } from 'cloudinary';
import formidable from 'formidable';
import fs from 'fs';

export const config = { api: { bodyParser: false } };

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const form = formidable({ multiples: false, maxFileSize: 500 * 1024 * 1024 });
  form.parse(req, async (err, fields, files) => {
    if (err) return res.status(500).json({ error: 'Upload failed' });
    try {
      let file = files.video || files.file;
      if (Array.isArray(file)) file = file[0];
      const filePath = file.filepath || file.path;

      // RTX FURY OPTIONS - frontend se aayenge
      let resOpt = fields.resolution || '4K';
      if (Array.isArray(resOpt)) resOpt = resOpt[0];
      let fpsOpt = fields.fps || '120';
      if (Array.isArray(fpsOpt)) fpsOpt = fpsOpt[0];

      // Resolution Map - 4K HD Everything
      const resMap = {
        '720p': { w: 1280, h: 720 },
        '1080p': { w: 1920, h: 1080 },
        '1440p': { w: 2560, h: 1440 },
        '4K': { w: 3840, h: 2160 },
        '4K_HD': { w: 3840, h: 2160 }
      };
      const r = resMap[resOpt] || resMap['4K'];

      // RTX FURY - Full Transformation - FIXED: eager_async false
      const result = await cloudinary.uploader.upload(filePath, {
        resource_type: 'video',
        folder: 'pixelpure',
        eager: [{
          width: r.w,
          height: r.h,
          crop: 'scale',
          fps: String(parseInt(fpsOpt)),
          video_codec: 'h264',
          audio_codec: 'aac',
          quality: 'auto:best',
          bit_rate: '40m',
          effect: 'sharpen:100',
        }],
        eager_async: false,
      });

      fs.unlinkSync(filePath);

      // Optimized video ka link - eager wala, original nahi
      let finalUrl = result.secure_url;
      if (result.eager && result.eager[0] && result.eager[0].secure_url) {
        finalUrl = result.eager[0].secure_url;
      }

      return res.status(200).json({
        success: true,
        url: finalUrl,
        eager: result.eager,
        optimized_fps: fpsOpt,
        optimized_resolution: `${r.w}x${r.h}`,
        message: `Optimized to ${resOpt} ${fpsOpt}FPS 4K HD`
      });
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  });
}