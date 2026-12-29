
import React, { useEffect, useRef, useState } from 'react';
import {
  countStableDirection,
  getEyeLineAngle,
  getTiltDirection
} from './headTiltLogic.js';
import './head-tilt.css';

const VISION_WASM =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';

const FACE_MODEL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

async function loadFaceLandmarkerScript() {
  const module = await import(
    /* @vite-ignore */
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs'
  );

  const vision = module.default || module;
  const FaceLandmarker = vision.FaceLandmarker || module.FaceLandmarker;
  const FilesetResolver = vision.FilesetResolver || module.FilesetResolver;

  if (!FaceLandmarker || !FilesetResolver) {
    throw new Error('Face detection could not be loaded.');
  }

  return { FaceLandmarker, FilesetResolver };
}

async function createLandmarker() {
  const { FaceLandmarker, FilesetResolver } =
    await loadFaceLandmarkerScript();

  const fileset = await FilesetResolver.forVisionTasks(VISION_WASM);

  const options = {
    baseOptions: {
      modelAssetPath: FACE_MODEL,
      delegate: 'GPU'
    },
    runningMode: 'VIDEO',
    numFaces: 1,
    minFaceDetectionConfidence: 0.45,
    minFacePresenceConfidence: 0.45,
    minTrackingConfidence: 0.45
  };

  try {
    return await FaceLandmarker.createFromOptions(fileset, options);
  } catch (error) {
    console.warn('GPU unavailable. Switching to CPU.', error);

    return FaceLandmarker.createFromOptions(fileset, {
      ...options,
      baseOptions: {
        modelAssetPath: FACE_MODEL,
        delegate: 'CPU'
      }
    });
  }
}

export default function HeadTiltCamera({
  active,
  submitted,
  onDirection,
  onStatusChange,
  onError,
  onDetectedDirection
}) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const landmarkerRef = useRef(null);
  const animationRef = useRef(null);
  const callbacksRef = useRef({});
  const startingRef = useRef(false);

  const [cameraReady, setCameraReady] = useState(false);
  const [faceVisible, setFaceVisible] = useState(false);
  const [cameraStarted, setCameraStarted] = useState(false);
  const [cameraError, setCameraError] = useState('');

  callbacksRef.current = {
    onDirection,
    onStatusChange,
    onError,
    onDetectedDirection
  };

  function stopCamera() {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }

    animationRef.current = null;

    if (landmarkerRef.current) {
      landmarkerRef.current.close();
      landmarkerRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraReady(false);
    setFaceVisible(false);
    setCameraStarted(false);
  }

  useEffect(() => {
    if (!active || submitted) {
      stopCamera();
    }

    return () => stopCamera();
  }, [active, submitted]);

  async function startCamera() {
    if (
      startingRef.current ||
      cameraStarted ||
      !active ||
      submitted
    ) return;

    startingRef.current = true;
    setCameraError('');
    callbacksRef.current.onError?.('');

    callbacksRef.current.onStatusChange?.(
      'Requesting camera permission...'
    );

    try {
      if (
        !window.isSecureContext ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        throw new Error(
          'Camera access requires HTTPS. Open the secure game website.'
        );
      }

      let stream;

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: 'user' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
            frameRate: { ideal: 24, max: 30 }
          }
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: 'user' }
        });
      }

      streamRef.current = stream;

      const video = videoRef.current;

      if (!video) {
        throw new Error('Camera preview could not be opened.');
      }

      video.srcObject = stream;
      video.setAttribute('playsinline', 'true');
      video.muted = true;

      await video.play();

      callbacksRef.current.onStatusChange?.(
        'Camera connected. Loading face detection...'
      );

      const landmarker = await createLandmarker();
      landmarkerRef.current = landmarker;

      setCameraStarted(true);
      setCameraReady(true);

      let neutralSamples = [];
      let neutralAngle = null;
      let previousDirection = null;
      let previousFrames = 0;
      let directionSent = false;
      let lastFaceVisible = false;
      let lastStatus = '';

      function reportStatus(message) {
        if (message !== lastStatus) {
          lastStatus = message;
          callbacksRef.current.onStatusChange?.(message);
        }
      }

      function detect() {
        if (
          !videoRef.current ||
          !landmarkerRef.current ||
          !streamRef.current
        ) return;

        try {
          if (videoRef.current.readyState >= 2) {
            const result = landmarkerRef.current.detectForVideo(
              videoRef.current,
              performance.now()
            );

            const landmarks = result.faceLandmarks?.[0];
            const visible = Boolean(landmarks);

            if (visible !== lastFaceVisible) {
              lastFaceVisible = visible;
              setFaceVisible(visible);
            }

            if (!landmarks) {
              neutralSamples = [];
              neutralAngle = null;
              previousDirection = null;
              previousFrames = 0;
              directionSent = false;

              reportStatus(
                'Face not detected. Keep your full face visible.'
              );

              callbacksRef.current.onDetectedDirection?.(null);
            } else if (neutralAngle === null) {
              const angle = getEyeLineAngle(landmarks);

              if (angle !== null) {
                neutralSamples.push(angle);
              }

              if (neutralSamples.length >= 10) {
                const sin = neutralSamples.reduce(
                  (sum, value) => sum + Math.sin(value),
                  0
                );

                const cos = neutralSamples.reduce(
                  (sum, value) => sum + Math.cos(value),
                  0
                );

                neutralAngle = Math.atan2(sin, cos);

                reportStatus(
                  'Ready! Tilt your head LEFT or RIGHT.'
                );
              } else {
                reportStatus(
                  'Calibrating — look straight at the screen...'
                );
              }

              callbacksRef.current.onDetectedDirection?.(null);
            } else {
              const direction = getTiltDirection(
                landmarks,
                0.075,
                neutralAngle
              );

              callbacksRef.current.onDetectedDirection?.(direction);

              if (!direction) {
                previousDirection = null;
                previousFrames = 0;
                directionSent = false;

                reportStatus(
                  'Ready! Tilt your head LEFT or RIGHT.'
                );
              } else {
                const stable = countStableDirection(
                  previousDirection,
                  previousFrames,
                  direction
                );

                previousDirection = stable.direction;
                previousFrames = stable.frames;

                if (stable.stable && !directionSent) {
                  directionSent = true;

                  reportStatus(
                    `Detected ${stable.direction.toUpperCase()} — answer selected.`
                  );

                  callbacksRef.current.onDirection?.(
                    stable.direction
                  );
                }
              }
            }
          }
        } catch (error) {
          console.error('Head Tilt detection failed:', error);
        }

        animationRef.current = requestAnimationFrame(detect);
      }

      detect();
    } catch (error) {
      console.error('Head Tilt camera setup failed:', error);

      stopCamera();

      let message = error?.message || 'Camera could not start.';

      if (
        error?.name === 'NotAllowedError' ||
        error?.name === 'PermissionDeniedError'
      ) {
        message =
          'Camera permission was blocked. Allow camera access for this website in your browser settings, then tap Enable camera again.';
      } else if (error?.name === 'NotFoundError') {
        message = 'No camera was found on this device.';
      } else if (error?.name === 'NotReadableError') {
        message =
          'The camera is being used by another app. Close that app and try again.';
      }

      setCameraError(message);
      callbacksRef.current.onError?.(message);

      callbacksRef.current.onStatusChange?.(
        'Camera unavailable. You can still answer manually.'
      );
    } finally {
      startingRef.current = false;
    }
  }

  return (
    <div className="head-tilt-camera">
      <video
        ref={videoRef}
        muted
        playsInline
        autoPlay
        aria-label="Camera preview for head tilt detection"
        className="head-tilt-camera-video"
      />

      {!cameraStarted && active && !submitted && (
        <button
          type="button"
          className="head-tilt-camera-start"
          onClick={startCamera}
        >
          Enable camera
        </button>
      )}

      <span className="head-tilt-camera-indicator">
        <span
          className={`head-tilt-camera-dot ${
            cameraReady ? 'is-ready' : ''
          }`}
        />

        {cameraReady
          ? faceVisible
            ? 'Camera ready · Face detected'
            : 'Camera ready · Looking for face'
          : 'Camera not enabled'}
      </span>

      {cameraError && (
        <p className="head-tilt-camera-error" role="alert">
          {cameraError}
        </p>
      )}
    </div>
  );
}
