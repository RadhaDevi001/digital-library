export interface Book {
	id: string;
	title: string;
	author: string;
	category: string | null;
	description: string | null;
	cover_url: string;
	file_url: string;
	created_at: string;
}