const express = require('express');
const multer = require('multer');
const { exec } = require('child_process');
const fs = require('fs');
const app = express();
const PORT = 3000;
if (!fs.existsSync('uploads')) fs.mkdirSync('uploads');
const upload = multer({ dest: 'uploads/' });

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
  const input = req.file.path;
  const resVal = req.body.resolution || '3840:2160';
  const fpsVal = req.body.fps || '120';
  const output = `uploads/pixelpure-${Date.now()}.mp4`;
  const cmd = `ffmpeg -i "${input}" -vf "scale=${resVal}:flags=lanczos,fps=${fpsVal}" -c:v libx264 -crf 18 -preset veryfast -c:a aac "${output}" -y`;
  exec(cmd, (err) => {
    if (err) return res.send('Error: ' + err.message);
    res.send(`Done! <a href="/${output}" download>Download</a> <br><a href="https://www.tiktok.com/upload" target="_blank">Upload to TikTok</a>`);
  });
});

app.use('/uploads', express.static('uploads'));
app.listen(PORT, () => console.log(`PixelPure running on port ${PORT}`));
