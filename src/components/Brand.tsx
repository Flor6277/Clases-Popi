import Image from "next/image";

type BrandProps = {
    priority?: boolean;
};

export default function Brand({ priority = false }: BrandProps) {
    return (
        <span className="brand">
            <Image
                src="/logo-popi.png"
                alt="Poπ"
                width={240}
                height={80}
                className="brand__logo brand__logo--light"
                priority={priority}
            />
            <Image
                src="/logo-popi-dark.png"
                alt="Poπ"
                width={240}
                height={80}
                className="brand__logo brand__logo--dark"
                loading={priority ? "eager" : "lazy"}
            />
        </span>
    );
}
