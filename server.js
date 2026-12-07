const express = require('express');
const multer = require('multer');
const { execFile } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

// Vercel's filesystem is read-only except for the OS temp directory.
const UPLOAD_DIR = process.env.VERCEL ? path.join(os.tmpdir(), 'uploads') : path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
const upload = multer({ dest: UPLOAD_DIR });

const ALLOWED_RESOLUTIONS = new Set(['640:360', '1280:720', '1920:1080', '3840:2160']);
const ALLOWED_FPS = new Set(['30', '60', '120']);

app.get('/', (req, res) => {
  res.send(`
    <h2>PixelPure - Upload Pure 4K</h2>
    <div>PIXELPURE · ENGINE V2</div>
    <p>UPLOAD UP TO 4K 120 FPS — Bypass compression</p>
    <form action="/upload" method="post" enctype="multipart/form-data">
      <label>Resolution</label>
      <select name="resolution">
        <option value="640:360">640x360</option>
        <option value="1280:720">1280x720</option>
        <option value="1920:1080">1920x1080</option>
        <option value="3840:2160" selected>3840x2160 (4K)</option>
      </select>
      <label>FPS</label>
      <select name="fps">
        <option value="30">30</option>
        <option value="60">60</option>
        <option value="120" selected>120</option>
      </select>
      <input type="file" name="video" required>
      <button type="submit">Optimize & Upload</button>
    </form>
    <input type="url" id="tiktokLink" placeholder="https://www.tiktok.com/@yourusername" style="width:100%;padding:8px;margin:8px 0;">
    <a id="tiktokBtn" href="https://www.tiktok.com/upload" target="_blank" style="display:block;text-align:center;padding:10px;background:#000;color:#fff;text-decoration:none;border-radius:6px;">Upload to TikTok</a>
    <script>
      document.getElementById('tiktokLink').addEventListener('input', function(){
        let v=this.value.trim();
        document.getElementById('tiktokBtn').href = v ? v : 'https://www.tiktok.com/upload';
      });
    </script>
  `);
});

app.post('/upload', upload.single('video'), (req, res) => {
  if (!req.file) return res.status(400).send('No video uploaded.');
  const resVal = req.body.resolution || '3840:2160';
  const fpsVal = req.body.fps || '120';
  if (!ALLOWED_RESOLUTIONS.has(resVal) || !ALLOWED_FPS.has(fpsVal)) {
    fs.unlink(req.file.path, () => {});
    return res.status(400).send('Invalid resolution or FPS.');
  }
  const input = req.file.path;
  const outputName = `pixelpure-${Date.now()}.mp4`;
  const output = path.join(UPLOAD_DIR, outputName);
  const args = [
    '-i', input,
    '-vf', `scale=${resVal}:flags=lanczos,fps=${fpsVal}`,
    '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast',
    '-c:a', 'aac', output, '-y',
  ];
  execFile('ffmpeg', args, (err) => {
    fs.unlink(input, () => {});
    if (err) {
      console.error('ffmpeg failed:', err.message);
      return res.status(500).send('Error: video processing failed.');
    }
    res.send(`Done! <a href="/uploads/${outputName}" download>Download</a> <br><a href="https://www.tiktok.com/upload" target="_blank">Upload to TikTok</a>`);
  });
});

app.use('/uploads', express.static(UPLOAD_DIR));

if (require.main === module) {
  app.listen(PORT, () => console.log(`PixelPure running on port ${PORT}`));
}

module.exports = app;
