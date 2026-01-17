import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
    title: 'Sanjaya Uvacca | Recursive Mastery Tutor',
    description: 'A deterministic, mastery-first tutoring system.',
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="en">
            <body suppressHydrationWarning>{children}</body>
        </html>
    )
}
