export interface BlogCardTypes {
  id: any;
  title: string;
  slug: any;
  excerpt: string;
  date: any;
  coverImage: { url: any; width?: number; height?: number } | null;
  tags: string[] | null;
}
