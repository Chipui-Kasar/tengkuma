export interface ProductTypes {
  id: string;
  title: string;
  affiliateLink: string;
  description: string | null;
  details?: string | null; // one per line
  price: number | null;
  image: { url: string } | null; // uploaded to Hygraph
  imageUrl: string | null; // or a pasted image address
}
