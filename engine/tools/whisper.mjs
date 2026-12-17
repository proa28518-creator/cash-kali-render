// Installs the free word timing (whisper.cpp, runs on your own computer). About 150 MB, once.
import fs from 'node:fs';
import path from 'node:path';
import {installWhisperCpp, downloadWhisperModel} from '@remotion/install-whisper-cpp';
const to = path.resolve(import.meta.dirname, '..', '.whisper'), model = path.join(to, 'ggml-medium.bin');
if (fs.existsSync(model) && fs.statSync(model).size > 1.4e9) { console.log('Word timing is already installed.'); process.exit(0); }
try { console.log('Installing word timing…'); if (!fs.existsSync(to)) await installWhisperCpp({to, version: '1.5.5', printOutput: false}); if (fs.existsSync(model)) fs.rmSync(model); await downloadWhisperModel({model: 'medium', folder: to, printOutput: false}); console.log('Word timing is ready.'); }
catch (e) { if (!fs.existsSync(model)) fs.rmSync(to, {recursive: true, force: true}); console.error('Word timing did not install: ' + e.message + '\nFilms without a voice still work. Try again later.'); process.exit(1); }
