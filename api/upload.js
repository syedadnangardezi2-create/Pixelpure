import { v2 as cloudinary } from 'cloudinary';import path from 'path';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(_filename);
import formidable from 'formidable';
import fs from 'fs';

export const config = {
  api: {
    bodyParser: false,
  },
};

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }0

  const form = formidable({ maxFileSize: 100 * 1024 * 1024 });

  form.parse(req, async (err, fields, files) => {
    if (err) return res.status(500).json({ error: err.message });

    const file = files.file?.[0] || files.video?.[0] || Object.values(files)[0]?.[0];
    if (!file) return res.status(400).json({ error: 'No file uploaded' });

    try {
      const result = await cloudinary.uploader.upload(file.filepath, {
        folder: 'pixelpure',
        resource_type: 'auto',
      });
      fs.unlinkSync(file.filepath);
      return res.status(200).json({ url: result.secure_url });
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  });
}
