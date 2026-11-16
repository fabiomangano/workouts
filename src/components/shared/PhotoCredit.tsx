interface PhotoCreditProps {
    children: string
}

export function PhotoCredit({ children }: PhotoCreditProps) {
    return <p className="absolute inset-x-0 bottom-24 z-10 px-4 text-center text-[10px] text-text-secondary/40">
        {children}
    </p>
}