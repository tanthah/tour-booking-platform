/**
 * Khởi tạo thư mục `tourgo-test/` và bộ tệp/payload mẫu dùng chung cho toàn bộ test case.
 * - Có thể gọi từ bất kỳ file test nào:
 *     const { ensureTourgoTestDir, getTestAssets, getSecurityPayloads, writeTestLog } = require('./setup_tourgo_test');
 *     const ctx = ensureTourgoTestDir();
 * - Hoặc chạy độc lập để sinh sẵn tệp mẫu cho kiểm thử thủ công trên UI:
 *     node tests/setup_tourgo_test.js
 */
const fs = require('fs');
const path = require('path');

const DEFAULT_TEST_DIR = process.env.TOURGO_TEST_DIR
  ? path.resolve(process.env.TOURGO_TEST_DIR)
  : path.resolve(__dirname, 'tourgo-test');

// JPEG 1x1 pixel hợp lệ tối giản (SOI -> APP0 -> DQT -> SOF0 -> DHT -> SOS -> EOI)
const MINIMAL_VALID_JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=',
  'base64'
);

// PNG 1x1 pixel trong suốt hợp lệ tối giản
const MINIMAL_VALID_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64'
);

// Tạo buffer WAV PCM 16-bit mono hợp lệ (0.2 giây im lặng, 8000Hz)
function createMinimalValidWav() {
  const sampleRate = 8000;
  const numSamples = 1600;
  const dataSize = numSamples * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); // PCM chunk size
  buf.writeUInt16LE(1, 20);  // PCM format
  buf.writeUInt16LE(1, 22);  // Mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);
  return buf;
}

// Frame MP3 MPEG-1 Layer 3 128kbps 44.1kHz tối giản
function createMinimalValidMp3() {
  const frameHeader = Buffer.from([0xff, 0xfb, 0x90, 0x00]);
  const frameBody = Buffer.alloc(413, 0x00); // 417 bytes = 1 MP3 frame
  return Buffer.concat([frameHeader, frameBody]);
}

function writeFileIfMissing(filePath, content) {
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, content);
  }
}

/**
 * Đảm bảo thư mục `tourgo-test/` (cùng các thư mục con images, audio, payloads, logs)
 * và các file mẫu phục vụ test tự động + test thủ công đều tồn tại.
 */
function ensureTourgoTestDir(baseDir = DEFAULT_TEST_DIR) {
  const dirs = {
    root: baseDir,
    images: path.join(baseDir, 'images'),
    audio: path.join(baseDir, 'audio'),
    payloads: path.join(baseDir, 'payloads'),
    logs: path.join(baseDir, 'logs'),
  };

  for (const dirPath of Object.values(dirs)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }

  // 1. Ảnh mẫu hợp lệ (6 ảnh: img1..img5.jpg + img6.png)
  for (let i = 1; i <= 5; i += 1) {
    writeFileIfMissing(path.join(dirs.images, `img${i}.jpg`), MINIMAL_VALID_JPEG);
  }
  writeFileIfMissing(path.join(dirs.images, 'img6.png'), MINIMAL_VALID_PNG);

  // 2. Ảnh vượt ngưỡng 5MB (5.5 MB) cho TC-47.3
  const oversizePath = path.join(dirs.images, 'oversize_6mb.jpg');
  if (!fs.existsSync(oversizePath)) {
    const padSize = Math.ceil(5.5 * 1024 * 1024) - MINIMAL_VALID_JPEG.length;
    const oversizeBuf = Buffer.concat([MINIMAL_VALID_JPEG, Buffer.alloc(padSize, 0x00)]);
    fs.writeFileSync(oversizePath, oversizeBuf);
  }

  // 3. File .exe giả danh .jpg và file SVG chứa XSS cho TC-47.3
  writeFileIfMissing(
    path.join(dirs.images, 'fake_exe.jpg'),
    Buffer.from('MZ\x90\x00\x03\x00\x00\x00This is a fake executable masquerading as jpg', 'binary')
  );
  writeFileIfMissing(
    path.join(dirs.images, 'xss.svg'),
    '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><script>alert(1)</script></svg>\n'
  );

  // 4. Âm thanh mẫu (hợp lệ <=2MB, >2MB, và file text giả)
  writeFileIfMissing(path.join(dirs.audio, 'notify_ok.wav'), createMinimalValidWav());
  const validMp3 = createMinimalValidMp3();
  writeFileIfMissing(path.join(dirs.audio, 'notify_ok.mp3'), validMp3);

  const oversizeAudioPath = path.join(dirs.audio, 'audio_3mb.mp3');
  if (!fs.existsSync(oversizeAudioPath)) {
    const padAudioSize = Math.ceil(2.5 * 1024 * 1024) - validMp3.length;
    fs.writeFileSync(oversizeAudioPath, Buffer.concat([validMp3, Buffer.alloc(padAudioSize, 0x00)]));
  }
  writeFileIfMissing(
    path.join(dirs.audio, 'invalid_audio.txt'),
    'Plain text file used to test invalid audio MIME rejection.\n'
  );
  writeFileIfMissing(
    path.join(dirs.audio, 'invalid_audio.mp3'),
    'Plain text content with .mp3 extension.\n'
  );

  // 5. Payloads XSS, NoSQL injection & 55 email test bulk (TC-28, TC-47)
  const bulk55Emails = Array.from({ length: 55 }, (_, i) => `bulk${String(i + 1).padStart(2, '0')}@tourgo.test`);
  const payloadsObj = {
    xss: [
      '<script>alert(1)</script>',
      '<img src=x onerror=alert(1)>',
    ],
    nosql: [
      { email: { $ne: null }, password: { $ne: null } },
      { search: { $regex: '.*' } },
    ],
    bulk55Emails,
    bulk55EmailsText: bulk55Emails.join(', '),
  };
  writeFileIfMissing(
    path.join(dirs.payloads, 'security_and_bulk.json'),
    JSON.stringify(payloadsObj, null, 2)
  );

  return {
    dirs,
    files: {
      validImages: [
        path.join(dirs.images, 'img1.jpg'),
        path.join(dirs.images, 'img2.jpg'),
        path.join(dirs.images, 'img3.jpg'),
        path.join(dirs.images, 'img4.jpg'),
        path.join(dirs.images, 'img5.jpg'),
        path.join(dirs.images, 'img6.png'),
      ],
      oversizeImage: oversizePath,
      fakeExeImage: path.join(dirs.images, 'fake_exe.jpg'),
      xssSvg: path.join(dirs.images, 'xss.svg'),
      validWav: path.join(dirs.audio, 'notify_ok.wav'),
      validMp3: path.join(dirs.audio, 'notify_ok.mp3'),
      oversizeAudio: oversizeAudioPath,
      invalidAudioTxt: path.join(dirs.audio, 'invalid_audio.txt'),
      invalidAudioMp3: path.join(dirs.audio, 'invalid_audio.mp3'),
      payloadsJson: path.join(dirs.payloads, 'security_and_bulk.json'),
    },
  };
}

function getTestAssets(baseDir = DEFAULT_TEST_DIR) {
  return ensureTourgoTestDir(baseDir);
}

function getSecurityPayloads(baseDir = DEFAULT_TEST_DIR) {
  const { files } = ensureTourgoTestDir(baseDir);
  return JSON.parse(fs.readFileSync(files.payloadsJson, 'utf8'));
}

function writeTestLog(suiteName, content, baseDir = DEFAULT_TEST_DIR) {
  const { dirs } = ensureTourgoTestDir(baseDir);
  const safeName = String(suiteName || 'test').replace(/[^a-zA-Z0-9_-]/g, '_');
  const logPath = path.join(dirs.logs, `${safeName}.log`);
  const line = `[${new Date().toISOString()}] ${content}\n`;
  fs.appendFileSync(logPath, line, 'utf8');
  return logPath;
}

if (require.main === module) {
  const ctx = ensureTourgoTestDir();
  console.log(`✅ Đã khởi tạo thư mục tourgo-test tại: ${ctx.dirs.root}`);
  console.log(`   - Ảnh mẫu (${ctx.files.validImages.length} ảnh hợp lệ + oversize + fake_exe + xss.svg): ${ctx.dirs.images}`);
  console.log(`   - Âm thanh mẫu (wav/mp3 hợp lệ + >2MB + invalid): ${ctx.dirs.audio}`);
  console.log(`   - Payloads XSS / NoSQL / 55 bulk emails: ${ctx.files.payloadsJson}`);
  console.log(`   - Thư mục log: ${ctx.dirs.logs}`);
}

module.exports = {
  DEFAULT_TEST_DIR,
  ensureTourgoTestDir,
  getTestAssets,
  getSecurityPayloads,
  writeTestLog,
};
