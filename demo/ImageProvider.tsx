import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";
const ImageContext = createContext<{
  url: string;
  setUrl: (url: string) => void;
} | null>(null);
export function ImageProvider({ children }: { children: ReactNode }) {
  const [url, setUrl] = useState("");
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  return (
    <ImageContext.Provider value={{ url, setUrl }}>
      {children}
    </ImageContext.Provider>
  );
}
export function useImage() {
  const image = useContext(ImageContext);
  if (!image) throw new Error("Missing ImageProvider");
  return image;
}
