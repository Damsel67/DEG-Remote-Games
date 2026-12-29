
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

// Load MediaPipe using its ES module.
async function loadFaceLandmarkerScript() {
  const module = await import(
    /* @vite-ignore */
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs'
  );

  const vision = module.default || module;

  const FaceLandmarker =
    vision.FaceLandmarker || module.FaceLandmarker;

  const FilesetResolver =
    vision.FilesetResolver || module.FilesetResolver;

  if (!FaceLandmarker || !FilesetResolver) {
    throw new Error('MediaPipe could not initialize.');
  }

  return { FaceLandmarker, FilesetResolver };
}

// Initialize face detection using CPU processing.
async function createLandmarker() {
  const { FaceLandmarker, FilesetResolver } =
    await loadFaceLandmarkerScript();

  const fileset = await FilesetResolver.forVisionTasks(VISION_WASM);

  return FaceLandmarker.createFromOptions(fileset, {
    baseOptions: {
      modelAssetPath: FACE_MODEL,
      delegate: 'CPU'
    },
    runningMode: 'VIDEO',
    numFaces: 1
  });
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

  const [cameraReady, setCameraReady] = useState(false);
  const [faceVisible, setFaceVisible] = useState(false);

  callbacksRef.current = {
    onDirection,
    onStatusChange,
    onError,
    onDetectedDirection
  };

  useEffect(() => {
    if (!active || submitted) return undefined;

    let cancelled = false;
    let stream = null;

    let previousDirection = null;
    let previousFrames = 0;
    let directionSent = false;

    let lastFaceVisible = false;
    let neutralSamples = [];
    let neutralAngle = null;
    let lastStatus = '';

    const reportStatus = (message) => {
      if (message !== lastStatus) {
        lastStatus = message;
        callbacksRef.current.onStatusChange?.(message);
      }
    };

    const stopTracks = () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        stream = null;
      }

      streamRef.current = null;
    };

    async function startCamera() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error(
            'Camera access requires HTTPS or localhost.'
          );
        }

        reportStatus('Requesting camera access...');

        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 640 },
            height: { ideal: 480 }
          },
          audio: false
        });

        if (cancelled) {
          stopTracks();
          return;
        }

        streamRef.current = stream;

        if (!videoRef.current) {
          throw new Error('Camera preview is unavailable.');
        }

        videoRef.current.srcObject = stream;

        await videoRef.current.play();

        reportStatus('Camera connected. Loading face detection...');

        const landmarker = await createLandmarker();

        if (cancelled) {
          landmarker.close();
          stopTracks();
          return;
        }

        landmarkerRef.current = landmarker;

        setCameraReady(true);

        reportStatus(
          'Camera ready. Keep your head straight while it calibrates.'
        );

        const detect = () => {
          if (
            cancelled ||
            !videoRef.current ||
            !landmarkerRef.current
          ) {
            return;
          }

          try {
            if (videoRef.current.readyState >= 2) {
              const result =
                landmarkerRef.current.detectForVideo(
                  videoRef.current,
                  performance.now()
                );

              const landmarks = result.faceLandmarks?.[0];
              const visible = Boolean(landmarks);

              if (visible !== lastFaceVisible) {
                lastFaceVisible = visible;
                setFaceVisible(visible);
              }

              // No face detected.
              if (!landmarks) {
                neutralSamples = [];
                neutralAngle = null;

                previousDirection = null;
                previousFrames = 0;
                directionSent = false;

                reportStatus(
                  'Looking for your face. Keep your face visible.'
                );

                callbacksRef.current.onDetectedDirection?.(null);
              }

              // Calibrate the player's normal head position.
              else if (neutralAngle === null) {
                const angle = getEyeLineAngle(landmarks);

                if (angle !== null) {
                  neutralSamples.push(angle);
                }

                if (neutralSamples.length >= 18) {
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
                    'Calibrating — keep your head straight...'
                  );
                }

                callbacksRef.current.onDetectedDirection?.(null);
              }

              // Detect head movement after calibration.
              else {
                const direction = getTiltDirection(
                  landmarks,
                  undefined,
                  neutralAngle
                );

                callbacksRef.current.onDetectedDirection?.(
                  direction
                );

                if (!direction) {
                  previousDirection = null;
                  previousFrames = 0;
                  directionSent = false;

                  reportStatus(
                    'Ready! Tilt your head LEFT or RIGHT.'
                  );
                } else {
                  const stableResult = countStableDirection(
                    previousDirection,
                    previousFrames,
                    direction
                  );

                  previousDirection = stableResult.direction;
                  previousFrames = stableResult.frames;

                  if (
                    stableResult.stable &&
                    !directionSent
                  ) {
                    directionSent = true;

                    reportStatus(
                      `Detected ${stableResult.direction.toUpperCase()} — answer selected.`
                    );

                    callbacksRef.current.onDirection?.(
                      stableResult.direction
                    );
                  }
                }
              }
            }
          } catch (error) {
            console.error(
              'Head Tilt detection frame failed:',
              error
            );
          }

          if (!cancelled) {
            animationRef.current =
              requestAnimationFrame(detect);
          }
        };

        detect();
      } catch (error) {
        console.error(
          'Head Tilt camera setup failed:',
          error
        );

        if (!cancelled) {
          setCameraReady(false);

          callbacksRef.current.onError?.(
            'Camera or face detection is unavailable. Allow camera access and use the LEFT / RIGHT buttons instead.'
          );

          reportStatus(
            'Manual answer mode — use the LEFT / RIGHT buttons.'
          );
        }
      }
    }

    startCamera();

    return () => {
      cancelled = true;

      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }

      animationRef.current = null;

      if (landmarkerRef.current) {
        landmarkerRef.current.close();
        landmarkerRef.current = null;
      }

      stopTracks();

      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }

      setCameraReady(false);
      setFaceVisible(false);
    };
  }, [active, submitted]);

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

      <span className="head-tilt-camera-indicator">
        <span
          className={
            cameraReady
              ? 'head-tilt-camera-dot is-ready'
              : 'head-tilt-camera-dot'
          }
        />

        {cameraReady
          ? faceVisible
            ? 'Camera ready · Face detected'
            : 'Camera ready · Looking for face'
          : 'Connecting camera'}
      </span>
    </div>
  );
}
