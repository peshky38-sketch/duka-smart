import { useState } from "react";
import { productIcon } from "../utils/productIcon";

// A product photo, falling back to its icon if the image is missing or fails to load.
function ProductPic({ p }) {
  const [failedSrc, setFailedSrc] = useState("");
  const image = p?.image;

  return image && failedSrc !== image ? (
    <img
      src={image}
      alt={p.name ? `${p.name} photo` : ""}
      loading="lazy"
      onError={() => setFailedSrc(image)}
    />
  ) : (
    productIcon(p || {})
  );
}

export default ProductPic;
