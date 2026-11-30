import { useEffect, useState } from "react";
import { productIcon } from "../utils/productIcon";

// A product photo, falling back to its emoji if the image is missing or fails to load.
function ProductPic({ p }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [p.image]);

  return p.image && !failed ? (
    <img src={p.image} alt={p.name ? `${p.name} photo` : ""} loading="lazy" onError={() => setFailed(true)} />
  ) : (
    productIcon(p)
  );
}

export default ProductPic;
