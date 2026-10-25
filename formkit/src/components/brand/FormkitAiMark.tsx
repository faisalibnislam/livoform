"use client";

import { useId } from "react";

/**
 * Formkit AI's own mark: a face in the green-to-blue circle, sparkles for
 * eyes. Wherever the assistant itself appears; other AI features keep the
 * plain sparkle. Ids are made per use, so several on one page never share a
 * gradient or filter.
 */
export function FormkitAiMark({ size = 20 }: { size?: number }) {
  const id = useId().replace(/:/g, "");
  const fill = `${id}-fill`;
  const inner = `${id}-inner`;
  const glow = `${id}-glow`;
  const sparkle = (d: string) => (
    <g filter={`url(#${glow})`}>
      <path d={d} fill="#fff" />
    </g>
  );
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" fill="none" aria-hidden focusable="false" style={{ display: "block", flex: "0 0 auto" }}>
      <g filter={`url(#${inner})`}>
        <rect width="512" height="512" rx="256" fill={`url(#${fill})`} />
        {sparkle(
          "M327.55 170.675C331.922 195.718 338.282 202.078 363.325 206.45C338.282 210.823 331.922 217.183 327.55 242.225C323.177 217.183 316.817 210.823 291.775 206.45C316.817 202.078 323.177 195.718 327.55 170.675Z",
        )}
        <path
          opacity="0.7"
          fill="#fff"
          d="M327.55 119C375.847 119 415 158.153 415 206.45C415 254.747 375.847 293.9 327.55 293.9H184.45C136.153 293.9 97.0001 254.747 97 206.45C97 158.153 136.153 119 184.45 119H327.55ZM184.6 143.05C149.475 143.05 121 171.525 121 206.649C121 241.775 149.474 270.25 184.6 270.25C219.725 270.25 248.2 241.775 248.2 206.649C248.2 171.524 219.725 143.05 184.6 143.05ZM327.55 142.85C292.425 142.85 263.951 171.324 263.95 206.449C263.95 241.574 292.425 270.05 327.55 270.05C362.675 270.05 391.15 241.574 391.15 206.449C391.15 171.324 362.675 142.85 327.55 142.85Z"
        />
        {sparkle(
          "M184.775 171C189.148 196.043 195.507 202.403 220.55 206.775C195.507 211.148 189.148 217.507 184.775 242.55C180.403 217.507 174.043 211.148 149 206.775C174.043 202.403 180.403 196.043 184.775 171Z",
        )}
        <path
          opacity="0.7"
          fill="#fff"
          d="M295.627 403.031C307.742 397.052 318.177 389.104 326.935 379.188C327.811 378.021 328.54 376.635 329.124 375.031C329.708 373.427 330 371.75 330 370C330 366.208 328.686 362.927 326.059 360.156C323.432 357.385 320.075 356 315.988 356C313.945 356 312.047 356.438 310.296 357.312C308.544 358.188 306.939 359.354 305.479 360.812C299.641 368.104 292.416 373.792 283.805 377.875C275.193 381.958 265.925 384 256 384C246.075 384 236.807 381.885 228.195 377.656C219.584 373.427 212.359 367.813 206.521 360.812C205.061 359.354 203.456 358.188 201.704 357.312C199.953 356.438 198.055 356 196.012 356C191.925 356 188.568 357.385 185.941 360.156C183.314 362.927 182 366.208 182 370C182 371.75 182.292 373.427 182.876 375.031C183.46 376.635 184.189 378.021 185.065 379.188C193.823 389.104 204.258 397.052 216.373 403.031C228.487 409.01 241.696 412 256 412C270.304 412 283.513 409.01 295.627 403.031Z"
        />
      </g>
      <defs>
        <filter id={inner} x="0" y="0" width="512" height="516" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
          <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
          <feOffset dy="4" />
          <feGaussianBlur stdDeviation="15" />
          <feComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.880315 0 0 0 0 0.954139 0 0 0 0 1 0 0 0 0.5 0" />
          <feBlend mode="normal" in2="shape" />
        </filter>
        <filter id={glow} x="-30" y="-30" width="572" height="572" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="15" />
          <feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.5 0" />
          <feBlend mode="normal" in="SourceGraphic" />
        </filter>
        <linearGradient id={fill} x1="256" y1="0" x2="256" y2="512" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7DC973" />
          <stop offset="1" stopColor="#11548E" />
        </linearGradient>
      </defs>
    </svg>
  );
}
