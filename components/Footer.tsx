import Image from "next/image";

export function Footer() {
  return (
    <footer className="footer paper">
      <div className="wrap">
        <ul className="hosts">
          <li><Image src="/assets/logos/nst.webp" alt="Newton School of Technology" width={480} height={129} /></li>
          <li><Image src="/assets/logos/adypu.webp" alt="Ajeenkya DY Patil University" width={540} height={156} /></li>
          <li><Image src="/assets/logos/shark-sphere.webp" alt="Shark Sphere" width={256} height={360} /></li>
        </ul>
        <div className="foot">
          <p>Organised by Shark Sphere, Newton School of Technology, Pune.</p>
          <p>
            <a href="mailto:taksh@shark-sphere.com">taksh@shark-sphere.com</a>{" "}
            <a href="https://www.instagram.com/taksh.esummit/" target="_blank" rel="noopener">Instagram</a>{" "}
            <a href="https://www.linkedin.com/company/shark-sphere/" target="_blank" rel="noopener">LinkedIn</a>{" "}
            <a href="https://www.shark-sphere.com/" target="_blank" rel="noopener">Shark Sphere</a>{" "}
            <a href="https://www.google.com/maps/search/?api=1&query=Ajeenkya+DY+Patil+University+Pune" target="_blank" rel="noopener">Find the campus</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
