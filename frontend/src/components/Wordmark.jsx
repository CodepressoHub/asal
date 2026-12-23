/*
  The logo is the product's own gesture: a name with a citation marker.
  The marker is a round blue badge to match the rounded, glassy interface;
  public/favicon.svg uses the same shapes and colours.
*/
export default function Wordmark({ size = 'md', tone = 'bone' }) {
  const big = size === 'lg'
  const onNight = tone === 'bone'

  return (
    <span
      className={`inline-flex items-start font-display font-semibold leading-none tracking-tight ${
        onNight ? 'text-bone' : 'text-ink'
      } ${big ? 'text-6xl' : 'text-[28px]'}`}
    >
      Asal
      <span
        aria-hidden="true"
        className={`ml-1 inline-grid place-items-center rounded-full bg-acid font-mono font-medium text-white shadow-[0_6px_14px_-6px_rgba(53,86,224,0.8)] ${
          big ? 'mt-1.5 size-7 text-sm' : 'mt-0.5 size-[17px] text-[10px]'
        }`}
      >
        1
      </span>
    </span>
  )
}
