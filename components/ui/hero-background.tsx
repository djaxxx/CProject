"use client";

import React from "react";
import { cn } from "@/lib/utils";

export function HeroBackground({
    children,
    className,
}: {
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                "relative flex w-full flex-col items-center justify-center overflow-hidden bg-slate-950",
                className
            )}
        >
            {/* Grid Pattern */}
            <div className="absolute inset-0 z-0 bg-[linear-gradient(to_right,#4f4f4f2e_1px,transparent_1px),linear-gradient(to_bottom,#4f4f4f2e_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />

            {/* Glowing Orbs */}
            <div className="absolute top-0 left-1/4 h-96 w-96 -translate-x-1/2 rounded-full bg-violet-500/20 blur-[100px]" />
            <div className="absolute top-0 right-1/4 h-96 w-96 translate-x-1/2 rounded-full bg-cyan-500/20 blur-[100px]" />

            {/* Content */}
            <div className="relative z-10 w-full">{children}</div>

            {/* Bottom Fade */}
            <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-slate-950 to-transparent" />
        </div>
    );
}
