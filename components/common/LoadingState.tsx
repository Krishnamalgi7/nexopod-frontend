
interface LoadingStateProps {
  size?: number;
  className?: string;
}

export default function LoadingState({
  size = 96,
  className = "",
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className={`flex items-center justify-center ${className}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="loader-teal" x1="20" y1="15" x2="80" y2="85">
            <stop stopColor="#00BFA5" />
            <stop offset="1" stopColor="#00C99A" />
          </linearGradient>

          <linearGradient id="loader-light" x1="25" y1="20" x2="75" y2="80">
            <stop stopColor="#E4F7F3" />
            <stop offset="1" stopColor="#00C99A" />
          </linearGradient>
        </defs>

        {/* Rotating segmented progress ring */}
        <g
          className="origin-center animate-[spin_2.4s_linear_infinite]"
          strokeWidth="2.5"
          strokeLinecap="round"
        >
          <path d="M50 7 A43 43 0 0 1 82 21" stroke="#00BFA5" />
          <path d="M91 50 A41 41 0 0 1 78 81" stroke="#00C99A" />
          <path d="M50 93 A43 43 0 0 1 18 79" stroke="#E4F7F3" />
          <path d="M8 50 A42 42 0 0 1 22 19" stroke="#00BFA5" />
        </g>

        {/* Pulsing 3D cube */}
        <g className="origin-center animate-[pulse_2s_ease-in-out_infinite]">
          <path
            d="M50 25 L76 39 L50 53 L24 39 Z"
            fill="url(#loader-light)"
          />
          <path
            d="M24 39 L50 53 L50 82 L24 68 Z"
            fill="#00BFA5"
          />
          <path
            d="M76 39 L50 53 L50 82 L76 68 Z"
            fill="#00C99A"
          />
          <path
            d="M50 25 L76 39 L50 53 L24 39 Z"
            stroke="#00BFA5"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M24 39 L50 53 L50 82 L24 68 Z"
            stroke="#00BFA5"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M76 39 L50 53 L50 82 L76 68 Z"
            stroke="#00C99A"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    </div>
  );
}
