import { productIcon } from "../utils/productIcon";

// a product's photo, or its emoji when no photo was added. Goes inside a sized box (.emoji-tile or .pic)
function ProductPic({ p }) {
  return p.image ? <img src={p.image} alt="" loading="lazy" /> : productIcon(p);
}

export default ProductPic;
