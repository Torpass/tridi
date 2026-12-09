# data/live: live pose from the camera

Camera → MediaPipe Pose Landmarker in the browser, every frame → when recording stops, a `PoseClip` with `source: "camera"`, the same as the one [`../extract.py`](../extract.py) makes from an uploaded video ([contract](../../docs/contract.md)). Owner: Juan. The web uses it (César, `web/TAREAS.md` W4).

## How to run it

```bash
cd data/live
npm install
npm run dev      # demo: camera or a video, skeleton on top, record and download the PoseClip
npm run check    # in Node: a synthetic person walks at 1.2 m/s; the clip must meet the contract and give that speed
npm run build    # static dist/
```

## For the web (César): `createLiveCapture`

```js
import { createLiveCapture, drawSkeleton, CameraError } from 'tridi-live'; // or '../data/live/src/index.js'

try {
  const live = await createLiveCapture(videoElement, {
    model: 'full',                                   // 'lite' on phones
    onProgress: ({ stage, done }) => {},             // 'model' and then 'camera'
    onPose: (pose) => drawSkeleton(ctx, pose?.landmarks, pose?.visible), // every frame; null if nobody is there
  });
  live.startRecording();
  const clip = live.stopRecording(); // PoseClip ready for the gallery or the retargeting
  live.fps();                        // frames processed in the last second
  live.stop();                       // turns the camera off and frees the model
} catch (e) {
  if (e instanceof CameraError) show(e.message); // message in Spanish: permission denied or no camera
}
```

The web provides the `<video>` (and a `<canvas>` on top for `drawSkeleton`, with the video's size in pixels). With the `stream` option you can pass another `MediaStream` instead of the camera, for example `videoFromFile.captureStream()`: that is how it was tested without a webcam. `facingMode: 'environment'` asks for a phone's back camera (to film another person); the default is `'user'`.

## The phone as a camera (Live)

To film someone standing without moving the Mac ([contract](../../docs/contract.md#the-phone-as-a-camera-proposed-by-juan-2026-10-24)). On the Mac, Live → "Use the phone as a camera" opens a session on the video server and shows a QR code; the phone scans it, opens `#/camara/<session>` (with the tunnel's `?api=`), asks for its back camera and sends the poses; the Mac receives them and treats them **the same as its webcam's**: the robot copies and Record saves the same `PoseClip`. The server only passes them from one side to the other, in memory ([`../relay.py`](../relay.py)): it stores neither video nor poses.

```js
import { openPhoneSession, phonePageUrl, createPhoneCapture, createPhoneSender, createImageGrabber, closePhoneSession } from 'tridi-live';

// On the Mac (web/src/screens/live.js): same interface as createLiveCapture, plus source, size(), onImage and onStatus.
const { sessionId } = await openPhoneSession(base);
const url = phonePageUrl('https://tridi-alpha.vercel.app/', base, sessionId); // what goes in the QR code
const live = createPhoneCapture(base, sessionId, { onPose, onImage: (src) => (img.src = src), onStatus: ({ state }) => {} });
live.startRecording(); live.stopRecording(); live.fps(); live.stop(); // stop() closes the session and the phone sees it

// On the phone (web/src/screens/phone.js): the same capture, back camera, and every pose is sent.
const sender = createPhoneSender(base, sessionId, { onStatus: ({ state, fps, watchedS }) => {} });
const grabber = createImageGrabber(video); // the camera image for the Mac, 15 per second
const cam = await createLiveCapture(video, { model: 'lite', facingMode: 'environment', onPose: (pose) => sender.push(pose, video.videoWidth, video.videoHeight, grabber.grab()) });
```

- **States.** On the Mac: `waiting` (the QR code on screen), `streaming`, `lost` (5 s without frames: a tunnel drop lasts 1 or 2 s, a locked phone does not come back) and `ended` (the phone or the server closed the session). On the phone: `sending`, `unwatched` (the Mac has not asked for 5 s), `offline` (the server does not answer; frames wait for the next attempt, up to 1 s) and `ended`.
- **The Mac sees what the phone sees.** One out of every two frames carries the camera image as JPEG (480 px on the long side, at 60 %, ~20 KB): the Mac puts it where the webcam video would go and draws the skeleton on top, without mirroring because the back camera films someone else. Since image and pose travel in the same frame, they never drift apart. That is ~300 KB/s through the tunnel; a batch that fell behind is retried without its old images.
- **The One Euro filter runs only once, on the phone** (inside `createLiveCapture`); the Mac plays the frames as they are. Since they arrive in bursts of ~3 every 100 ms, `createPhoneCapture` plays them back on time (the phone's clock plus the largest delay seen in the last 2 s): the robot moves at 30 frames per second and not in jumps of 10.
- **Expected latency: 150 to 300 ms** from the person to the robot: the batch wait (50 ms on average), two trips through the tunnel and the playback. Enough for the robot to copy; not enough for a reflex game.
- **HTTPS.** The camera only exists on secure pages: that is why the QR code points to the deploy (`tridi-alpha.vercel.app`) even if the Mac is on `localhost:5173`, and the server has to be the tunnel (`?api=` from `data/serve.sh`), never `127.0.0.1`. Without a server, the button only says why and the webcam keeps working the same.
- **Testing it without a browser:** with the server running, `npm run check-relay`: a fake phone walks 4 s at 1.2 m/s through the real relay, the fake Mac records and the clip recovers that speed; one out of every two frames carries an image the size of a real one and the Mac shows them all, in order; then the phone goes quiet and the Mac notices after 5 s.

## Uploading videos to the server (César, W5 and W6)

```js
import { findApiUrl, checkApi, uploadVideo, watchJob, chooseSubject, firstFrameUrl, fetchClip, UploadError } from 'tridi-live';

const base = await findApiUrl({ fallback: 'http://127.0.0.1:8000' }); // ?api=, the last one that worked, or the one serve.sh published
if (!(await checkApi(base))) showGalleryOnly(); // server off: the web keeps going with the preloaded clips
const jobId = await uploadVideo(base, file, { onProgress: ({ sent, total }) => {} }); // retries each chunk
const job = await watchJob(base, jobId, { onUpdate: (job) => {} }); // stages and progress of each video
const clip = await fetchClip(base, job.videos[0].clip_id);
// W5.3: draw job.videos[n].people over firstFrameUrl(base, jobId, n); with a click:
await chooseSubject(base, jobId, n, x, y); // and watchJob again
```

## Training a clip (WEB-2)

```js
import { sendClip, trainClip, watchTraining } from 'tridi-live';

const clipId = clip.source === 'camera' ? await sendClip(base, clip) : clip.id; // the camera sends its PoseClip (POST /clips)
const trainId = await trainClip(base, clipId); // into the queue; if it was already there, the same train_id
const train = await watchTraining(base, trainId, { onUpdate: (t) => {} }); // GET /train every 2 s, with network retries
// train.state === 'done' && !train.error → the delivery is at #/entrega/<clipId>
```

**Server URL:** the tunnel changes its URL on every start, so `data/serve.sh` writes it to a [gist](https://gist.github.com/juanevillam/78eb7f16b9c2d8d21a9abfe6607a98da) (`SERVER_GIST`) and `findApiUrl` looks for it in this order: the link's `?api=` (the phone's QR code carries it), the last one that worked in this browser if it still answers, and the gist's. The gist is read through the GitHub API (fresh within ~15 s, but 60 reads per hour per IP without a token) and, if that runs out, through the raw file (no limit, but up to 5 min of cache); since the saved one is tried first, a visitor only reads the gist when the server has moved. `resolveApiUrl` is the immediate version, without network. They only accept `http(s)` URLs.

Server errors arrive as `UploadError` with the message in Spanish. The format of each response is in the [contract](../../docs/contract.md).

## How it works

| File | What it does |
| --- | --- |
| `src/index.js` | Loads MediaPipe (WASM from jsDelivr and the model from Google, pinned version), opens the camera, processes each new frame in VIDEO mode and stores the samples while recording |
| `src/poseclip.js` | Samples → `PoseClip`. The same steps and thresholds as [`../lift.py`](../lift.py): minimum visibility, "flipped" frames, hip trajectory from the planted foot and from fitting to the camera, the contract's axes and origin. It also resamples to a fixed 30 fps, because webcams deliver frames at an irregular rate |
| `src/draw.js` | The skeleton over the video, same colors as `data.overlay` |
| `src/api.js` | Where the server is: `?api=`, the last URL that worked or the one `data/serve.sh` published in the gist, and whether it answers |
| `src/upload.js` | Video server client: chunked upload with retries, progress, choosing the subject |
| `src/relay.js` | The phone as a camera: the phone sends the poses in 100 ms batches, the Mac receives them with *long polling* and plays them back with the same interface as the webcam |
| `scripts/check.mjs` | Test without a browser |
| `scripts/check-relay.mjs` | Both halves of the relay against the real server, without a browser |

## Measured numbers (Mac M2, October 23)

| What | Value |
| --- | --- |
| Processing in the browser, `full` model with GPU | 30 fps (the video's rate) |
| Same walking video, same landmarks, JS vs Python | 0.77 vs 0.71 m/s |
| Live side-view walk (video as the camera) | 100% valid, 1.0 m/s |
| The same on October 24, first 8 s of the video | 30 fps, 100% valid, 1.14 m/s (Python with the `heavy` model gives 0.74 m/s over those 8 s) |

## Known limits

- **People far away or small are not seen:** without YOLO's crop, MediaPipe searches the whole image. The runner's video (26 px wide when she enters) gives 0 frames live and 97% in `extract.py`. For the booth webcam it does not matter: the person is close.
- **A single person:** live there is no YOLO or ByteTrack; MediaPipe follows the clearest body. With several people in frame it can pick any of them.
- **Under ~20 fps forward motion comes out wrong:** the trajectory follows the planted foot frame by frame and with gaps it loses steps. It happens with the tab hidden or on slow phones with `full`; `fps()` can be used to warn about it.
- The same limits as in [`../README.md`](../README.md): record from the side and with the whole body in frame.
