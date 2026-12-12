import React, { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface TimelineAnimationProps {
  children: React.ReactNode;
  animationNum: number;
  timelineRef: React.RefObject<HTMLElement | null>;
  as?: keyof JSX.IntrinsicElements;
  className?: string;
}

export const TimelineAnimation: React.FC<TimelineAnimationProps> = ({
  children,
  animationNum,
  timelineRef,
  as = "div",
  className = "",
}) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const target = timelineRef.current;
    if (!target) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [timelineRef]);

  const Tag = as as React.ElementType;

  return (
    <Tag
      className={cn(
        "transition-all duration-700 ease-out",
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4",
        className
      )}
      style={{ transitionDelay: `${Math.min(animationNum * 70, 500)}ms` }}
    >
      {children}
    </Tag>
  );
};
