/**
 * Reusable loading spinner component.
 * Props:
 *   message  — optional text to show next to spinner
 *   size     — 'sm' | 'md' | 'lg'  (default: 'md')
 *   center   — if true, centers in a full-height container
 */
export default function LoadingSpinner({
  message = 'Loading...',
  size = 'md',
  center = false,
}) {
  const sizeMap = {
    sm: 'h-4 w-4 border-2',
    md: 'h-5 w-5 border-2',
    lg: 'h-8 w-8 border-[3px]',
  };

  const textMap = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base',
  };

  const spinner = (
    <div className="flex items-center justify-center gap-3 text-blue-600">
      <div
        className={`${sizeMap[size]} border-blue-500 border-t-transparent rounded-full animate-spin`}
      />
      {message && (
        <span className={`${textMap[size]} font-medium`}>{message}</span>
      )}
    </div>
  );

  if (center) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        {spinner}
      </div>
    );
  }

  return spinner;
}
