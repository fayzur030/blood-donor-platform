"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { Search, UserPlus } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "cn";

interface BloodCellConfig {
  id: string;
  src: string;
  sizeClass: string;
  positionClass: string;
  depth: number;
  zIndexClass: string;
  blurClass?: string;
  opacityClass?: string;
  initialRotate: number;
  floatX: number;
  floatY: number;
  rotateDelta: number;
  duration: number;
  delay: number;
}

const BLOOD_CELLS: BloodCellConfig[] = [
  // Background plane (behind heart, softer focus, gentler parallax)
  {
    id: "rbc-bg-1",
    src: "/images/rbc-2.png",
    sizeClass: "w-11 h-11 sm:w-14 sm:h-14",
    positionClass: "top-[10%] left-[14%]",
    depth: 0.45,
    zIndexClass: "z-10",
    blurClass: "blur-[1.5px]",
    opacityClass: "opacity-75",
    initialRotate: -18,
    floatX: 10,
    floatY: -14,
    rotateDelta: 8,
    duration: 7.4,
    delay: 0.2,
  },
  {
    id: "rbc-bg-2",
    src: "/images/rbc-3.png",
    sizeClass: "w-8 h-16 sm:w-10 sm:h-20",
    positionClass: "top-[22%] right-[10%]",
    depth: 0.4,
    zIndexClass: "z-10",
    blurClass: "blur-[1.5px]",
    opacityClass: "opacity-70",
    initialRotate: 22,
    floatX: -8,
    floatY: 12,
    rotateDelta: -10,
    duration: 8.2,
    delay: 1.1,
  },
  {
    id: "rbc-bg-3",
    src: "/images/rbc-1.png",
    sizeClass: "w-10 h-10 sm:w-12 sm:h-12",
    positionClass: "bottom-[16%] left-[18%]",
    depth: 0.5,
    zIndexClass: "z-10",
    blurClass: "blur-[1px]",
    opacityClass: "opacity-80",
    initialRotate: 14,
    floatX: 12,
    floatY: 10,
    rotateDelta: 7,
    duration: 7.8,
    delay: 0.6,
  },

  // Midground plane (around heart)
  {
    id: "rbc-mid-1",
    src: "/images/rbc-1.png",
    sizeClass: "w-14 h-14 sm:w-[70px] sm:h-[70px]",
    positionClass: "top-[6%] right-[22%]",
    depth: 0.95,
    zIndexClass: "z-30",
    opacityClass: "opacity-95",
    initialRotate: -10,
    floatX: -12,
    floatY: -16,
    rotateDelta: 12,
    duration: 6.8,
    delay: 0.4,
  },
  {
    id: "rbc-mid-2",
    src: "/images/rbc-2.png",
    sizeClass: "w-14 h-14 sm:w-[68px] sm:h-[68px]",
    positionClass: "top-[48%] left-[4%]",
    depth: 1.05,
    zIndexClass: "z-30",
    opacityClass: "opacity-95",
    initialRotate: 28,
    floatX: 14,
    floatY: -12,
    rotateDelta: -11,
    duration: 7.2,
    delay: 1.4,
  },
  {
    id: "rbc-mid-3",
    src: "/images/rbc-3.png",
    sizeClass: "w-9 h-20 sm:w-11 sm:h-24",
    positionClass: "bottom-[22%] right-[8%]",
    depth: 1.0,
    zIndexClass: "z-30",
    opacityClass: "opacity-90",
    initialRotate: -24,
    floatX: -10,
    floatY: 14,
    rotateDelta: 9,
    duration: 6.5,
    delay: 0.9,
  },

  // Foreground plane (closest to viewer, strongest parallax)
  {
    id: "rbc-fg-1",
    src: "/images/rbc-1.png",
    sizeClass: "w-16 h-16 sm:w-20 sm:h-20",
    positionClass: "bottom-[6%] right-[22%]",
    depth: 1.55,
    zIndexClass: "z-30",
    opacityClass: "opacity-100",
    initialRotate: 16,
    floatX: 14,
    floatY: -18,
    rotateDelta: -10,
    duration: 6.2,
    delay: 0.3,
  },
  {
    id: "rbc-fg-2",
    src: "/images/rbc-2.png",
    sizeClass: "w-14 h-14 sm:w-[76px] sm:h-[76px]",
    positionClass: "top-[24%] left-[4%]",
    depth: 1.45,
    zIndexClass: "z-30",
    opacityClass: "opacity-95",
    initialRotate: -20,
    floatX: -14,
    floatY: 16,
    rotateDelta: 12,
    duration: 7.0,
    delay: 1.7,
  },
];

interface FloatingBloodCellProps {
  cell: BloodCellConfig;
  parallaxX: MotionValue<number>;
  parallaxY: MotionValue<number>;
  shouldReduceMotion: boolean;
}

function FloatingBloodCell({
  cell,
  parallaxX,
  parallaxY,
  shouldReduceMotion,
}: FloatingBloodCellProps) {
  const x = useTransform(parallaxX, (val) => val * cell.depth);
  const y = useTransform(parallaxY, (val) => val * cell.depth);

  return (
    <motion.div
      aria-hidden="true"
      style={shouldReduceMotion ? undefined : { x, y }}
      className={cn(
        "pointer-events-none absolute select-none will-change-transform",
        cell.positionClass,
        cell.zIndexClass
      )}
    >
      <motion.div
        initial={{ rotate: cell.initialRotate }}
        animate={
          shouldReduceMotion
            ? { rotate: cell.initialRotate }
            : {
                x: [0, cell.floatX, -cell.floatX * 0.5, 0],
                y: [0, cell.floatY, cell.floatY * 0.35, 0],
                rotate: [
                  cell.initialRotate,
                  cell.initialRotate + cell.rotateDelta,
                  cell.initialRotate - cell.rotateDelta * 0.5,
                  cell.initialRotate,
                ],
              }
        }
        transition={
          shouldReduceMotion
            ? undefined
            : {
                duration: cell.duration,
                delay: cell.delay,
                repeat: Infinity,
                ease: "easeInOut",
              }
        }
        className={cn(
          "relative drop-shadow-[0_14px_20px_rgba(36,27,30,0.18)] dark:drop-shadow-[0_14px_24px_rgba(0,0,0,0.55)]",
          cell.sizeClass,
          cell.blurClass,
          cell.opacityClass
        )}
      >
        <Image
          src={cell.src}
          alt=""
          fill
          sizes="96px"
          className="object-contain"
        />
      </motion.div>
    </motion.div>
  );
}

export function HeroBanner() {
  const sectionRef = useRef<HTMLElement>(null);
  const shouldReduceMotion = Boolean(useReducedMotion());

  // Normalized pointer coordinates (-0.5 to 0.5)
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const springConfig = { stiffness: 110, damping: 22, mass: 0.8 };
  const smoothX = useSpring(pointerX, springConfig);
  const smoothY = useSpring(pointerY, springConfig);

  // 3D tilt & translation for the centerpiece heart
  const heartRotateY = useTransform(smoothX, [-0.5, 0.5], [-9, 9]);
  const heartRotateX = useTransform(smoothY, [-0.5, 0.5], [7, -7]);
  const heartTranslateX = useTransform(smoothX, [-0.5, 0.5], [-12, 12]);
  const heartTranslateY = useTransform(smoothY, [-0.5, 0.5], [-10, 10]);

  // Base parallax offset for surrounding blood cells
  const cellParallaxX = useTransform(smoothX, [-0.5, 0.5], [-20, 20]);
  const cellParallaxY = useTransform(smoothY, [-0.5, 0.5], [-16, 16]);

  function handlePointerMove(event: React.PointerEvent<HTMLElement>) {
    if (shouldReduceMotion || !sectionRef.current) return;
    const rect = sectionRef.current.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    pointerX.set(Math.max(-0.5, Math.min(0.5, nx)));
    pointerY.set(Math.max(-0.5, Math.min(0.5, ny)));
  }

  function handlePointerLeave() {
    pointerX.set(0);
    pointerY.set(0);
  }

  return (
    <section
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-labelledby="hero-heading"
      className="relative overflow-x-clip bg-background"
    >
      <div className="mx-auto max-w-[1320px] px-4 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Left Column: Editorial Copy & CTAs */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-start text-left lg:col-span-6"
          >
            <h1
              id="hero-heading"
              className="font-heading text-display-xl font-semibold tracking-tight text-foreground"
            >
              Donate Blood, Save Lives.
            </h1>

            <p className="mt-5 max-w-[52ch] text-body-lg text-muted-foreground sm:mt-6">
              Your one donation can bring hope to someone fighting for life.
              Become a donor and help build a healthier, stronger community.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5 sm:mt-9">
              <Link
                href="/search"
                className={cn(
                  buttonVariants({ variant: "default", size: "lg" }),
                  "h-11 rounded-[10px] px-6 text-sm font-medium shadow-xs"
                )}
              >
                <Search className="size-4" aria-hidden="true" />
                Find Blood Donors
              </Link>

              <Link
                href="/register"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-11 rounded-[10px] bg-card px-6 text-sm font-medium"
                )}
              >
                <UserPlus className="size-4" aria-hidden="true" />
                Become a Donor
              </Link>
            </div>
          </motion.div>

          {/* Right Column: 3D Anatomical Heart & Floating Red Blood Cells */}
          <div className="relative flex items-center justify-center lg:col-span-6">
            <div className="relative flex aspect-[4/4.2] w-full max-w-[440px] items-center justify-center sm:max-w-[500px] lg:max-w-[540px] [perspective:1200px]">
              {/* Single subtle radial glow behind the heart */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-[8%] rounded-full bg-[radial-gradient(circle_at_center,color-mix(in_oklch,var(--primary)_14%,transparent)_0%,color-mix(in_oklch,var(--primary)_4%,transparent)_46%,transparent_72%)]"
              />

              {/* Floating Red Blood Cells across 3 depth planes */}
              {BLOOD_CELLS.map((cell) => (
                <FloatingBloodCell
                  key={cell.id}
                  cell={cell}
                  parallaxX={cellParallaxX}
                  parallaxY={cellParallaxY}
                  shouldReduceMotion={shouldReduceMotion}
                />
              ))}

              {/* Main 3D Anatomical Human Heart */}
              <motion.div
                style={
                  shouldReduceMotion
                    ? undefined
                    : {
                        rotateX: heartRotateX,
                        rotateY: heartRotateY,
                        x: heartTranslateX,
                        y: heartTranslateY,
                        transformStyle: "preserve-3d",
                      }
                }
                initial={
                  shouldReduceMotion ? false : { opacity: 0, scale: 0.94 }
                }
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-20 flex w-[58%] max-w-[310px] items-center justify-center will-change-transform sm:w-[60%] sm:max-w-[330px]"
              >
                <motion.div
                  animate={
                    shouldReduceMotion
                      ? undefined
                      : {
                          y: [0, -10, 0],
                          rotateZ: [-1.2, 1.2, -1.2],
                          scale: [1, 1.014, 1],
                        }
                  }
                  transition={
                    shouldReduceMotion
                      ? undefined
                      : {
                          duration: 6.4,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }
                  }
                  className="relative aspect-[592/870] w-full"
                >
                  <Image
                    src="/images/anatomical-heart.png"
                    alt="Anatomical 3D human heart"
                    fill
                    priority
                    sizes="(max-width: 640px) 240px, (max-width: 1024px) 300px, 330px"
                    className="object-contain drop-shadow-[0_26px_38px_rgba(36,27,30,0.22)] dark:drop-shadow-[0_28px_46px_rgba(0,0,0,0.62)]"
                  />
                </motion.div>
              </motion.div>

              {/* Soft ambient floor shadow beneath the floating heart */}
              <motion.div
                aria-hidden="true"
                animate={
                  shouldReduceMotion
                    ? undefined
                    : {
                        scaleX: [1, 0.92, 1],
                        opacity: [0.22, 0.14, 0.22],
                      }
                }
                transition={
                  shouldReduceMotion
                    ? undefined
                    : {
                        duration: 6.4,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }
                }
                className="pointer-events-none absolute bottom-[6%] z-10 h-6 w-[44%] rounded-full bg-foreground/20 blur-xl dark:bg-black/60"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
