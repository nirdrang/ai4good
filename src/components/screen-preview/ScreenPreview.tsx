import { useCallback, useEffect, useRef } from "react";

export type ScreenPreviewProps = {
  html: string;
  title: string;
  pointing: boolean;
  onScreen: (key: string) => void;
  onPoint: (part: { screen: string; el: string }) => void;
};

export function ScreenPreview({ html, title, pointing, onScreen, onPoint }: ScreenPreviewProps) {
  const frame = useRef<HTMLIFrameElement>(null);

  const sendPointing = useCallback(() => {
    frame.current?.contentWindow?.postMessage({ type: "point", on: pointing }, "*");
  }, [pointing]);
  useEffect(sendPointing, [sendPointing]);

  useEffect(() => {
    const listen = ({ source, data }: MessageEvent) => {
      if (!frame.current || source !== frame.current.contentWindow) return;
      if (typeof data?.screen !== "string") return;
      if (data.type === "screen") onScreen(data.screen);
      if (data.type === "pointed" && typeof data.el === "string")
        onPoint({ screen: data.screen, el: data.el });
    };
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
  }, [onScreen, onPoint]);

  return (
    <iframe
      key={html}
      ref={frame}
      title={title}
      sandbox="allow-scripts"
      srcDoc={html}
      onLoad={sendPointing}
      className="block size-full border-0"
    />
  );
}
