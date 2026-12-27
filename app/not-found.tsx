import Link from "next/link";
export default function NotFound() {
  return <main className="wrap"><section className="intro"><h1>That play isn&rsquo;t here</h1>
    <p>It may have been removed from the list. <Link href="/">See all plays</Link></p></section></main>;
}
