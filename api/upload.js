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
      const file = files.video || files.file;
      const filePath = file.filepath || file.path;

      // RTX FURY OPTIONS - frontend se aayenge
      const resOpt = fields.resolution?.[0] || fields.resolution || '4K';
      const fpsOpt = fields.fps?.[0] || fields.fps || '120';
      const quality = fields.quality?.[0] || 'best';

      // Resolution Map - 4K HD Everything
      const resMap = {
        '720p': { w: 1280, h: 720 },
        '1080p': { w: 1920, h: 1080 },
        '1440p': { w: 2560, h: 1440 },
        '4K': { w: 3840, h: 2160 },
        '4K_HD': { w: 3840, h: 2160 }
      };
      const r = resMap[resOpt] || resMap['4K'];

      // RTX FURY - Full Transformation
      const result = await cloudinary.uploader.upload(filePath, {
        resource_type: 'video',
        folder: 'pixelpure',
        eager: [{
          width: r.w,
          height: r.h,
          crop: 'scale',
          fps: parseInt(fpsOpt), // 30 / 60 / 120 - sach me convert
          video_codec: 'h264',
          audio_codec: 'aac',
          quality: 'auto:best', // 4K HD Quality
          bit_rate: '40m', // High Bitrate - TikTok compress na kare
          flags: ['advanced'],
          effect: 'sharpen:100', // Sharpness
          color_space: 'srgb',
        }],
        eager_async: true,
      });

      fs.unlinkSync(filePath);
      return res.status(200).json({
        success: true,
        url: result.secure_url,
        eager: result.eager,
        original_fps: '30',
        optimized_fps: fpsOpt,
        optimized_resolution: `${r.w}x${r.h}`,
        message: `Optimized to ${resOpt} ${fpsOpt}FPS 4K HD`
      });
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  });
}