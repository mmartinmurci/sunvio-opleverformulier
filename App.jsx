import React, { useMemo, useRef, useState } from "react";
import SignatureCanvas from "react-signature-canvas";
import jsPDF from "jspdf";
import { Download, Mail, RotateCcw } from "lucide-react";

const yesNoFields = [
  { key: "conformTekening", label: "Werkzaamheden zijn conform tekening geplaatst" },
  { key: "gebruikersaanwijzingen", label: "Gebruikersaanwijzingen overhandigd" },
  { key: "zonderGebrekenEigendom", label: "Werkzaamheden zijn uitgevoerd zonder enige gebreken aan eigendommen van de klant" },
  { key: "tevredenKlant", label: "Werkzaamheden zijn tot tevredenheid van de klant geheel uitgevoerd" },
  { key: "geenGebrekenOplevering", label: "Geen gebreken geconstateerd op datum oplevering" },
  { key: "fotosGemaakt", label: "Zijn er ter plekke foto's gemaakt van de werkzaamheden / oplevering" },
];

const initialState = {
  datumOplevering: new Date().toISOString().slice(0, 10),
  plaats: "",
  opdrachtnummer: "",
  algemeneOpmerkingen: "",
  klantnaam: "",
  klantAdres: "",
  klantTelefoonnummer: "",
  klantOpmerkingen: "",
  hornbachAanwezigBijKlant: false,
  servicepartnerNaam: "",
  servicepartnerOpmerkingen: "",
  hornbachAanwezigBijServicepartner: false,
  hornbachMedewerkerNaam: "",
  hornbachVestiging: "",
  hornbachOpmerkingen: "",
  conformTekening: true,
  gebruikersaanwijzingen: true,
  zonderGebrekenEigendom: true,
  tevredenKlant: true,
  geenGebrekenOplevering: true,
  fotosGemaakt: false,
};

function Card({ title, children }) {
  return (
    <section className="card">
      {title && (
        <div className="card-header">
          <h2>{title}</h2>
        </div>
      )}
      <div className="card-body">{children}</div>
    </section>
  );
}

function Field({ label, children }) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
    </div>
  );
}

function YesNoRow({ label, value, onChange }) {
  return (
    <div className="yesno-row">
      <div className="yesno-label">{label}</div>
      <div className="yesno-actions">
        <button
          type="button"
          className={value ? "btn active" : "btn secondary"}
          onClick={() => onChange(true)}
        >
          JA
        </button>
        <button
          type="button"
          className={!value ? "btn active" : "btn secondary"}
          onClick={() => onChange(false)}
        >
          NEE
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [form, setForm] = useState(initialState);
  const klantSigRef = useRef(null);
  const serviceSigRef = useRef(null);
  const hornbachSigRef = useRef(null);

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const dossierTitel = useMemo(() => {
    const nr = form.opdrachtnummer?.trim() || "zonder-nummer";
    return `Sunvio Opleverformulier - ${nr}`;
  }, [form.opdrachtnummer]);

  const validate = () => {
    const required = [
      ["plaats", "Plaats"],
      ["opdrachtnummer", "Opdrachtnummer"],
      ["klantnaam", "Klantnaam"],
      ["klantAdres", "Adres"],
      ["klantTelefoonnummer", "Telefoonnummer"],
      ["servicepartnerNaam", "Naam servicepartner"],
    ];

    const missing = required
      .filter(([key]) => !String(form[key] || "").trim())
      .map(([, label]) => label);

    if (klantSigRef.current?.isEmpty()) missing.push("Handtekening klant");

    if (missing.length) {
      alert(`Vul eerst deze velden in:\n- ${missing.join("\n- ")}`);
      return false;
    }

    return true;
  };

  const getSignatureData = (ref) => {
    if (!ref.current || ref.current.isEmpty()) return null;
    return ref.current.getTrimmedCanvas().toDataURL("image/png");
  };

  const generatePdf = () => {
    if (!validate()) return null;

    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const left = 40;
    const right = 555;
    let y = 42;

    const line = (text, size = 11, gap = 18, bold = false) => {
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(size);
      const split = doc.splitTextToSize(String(text), right - left);
      doc.text(split, left, y);
      y += split.length * gap;
    };

    const section = (title) => {
      if (y > 740) {
        doc.addPage();
        y = 42;
      }
      y += 8;
      doc.setDrawColor(220, 220, 220);
      doc.line(left, y, right, y);
      y += 20;
      line(title, 14, 18, true);
    };

    line("Sunvio", 20, 24, true);
    line("Opleverformulier", 16, 22, true);
    line(`Datum oplevering: ${form.datumOplevering}`);
    line(`Plaats: ${form.plaats}`);
    line(`Opdrachtnummer: ${form.opdrachtnummer}`);

    section("Opleverstaat");
    yesNoFields.forEach((item) => {
      line(`${item.label}: ${form[item.key] ? "JA" : "NEE"}`);
    });
    line(`Eventuele opmerkingen / aandachtspunten: ${form.algemeneOpmerkingen || "-"}`);

    section("Klantgegevens");
    line(`Klantnaam: ${form.klantnaam}`);
    line(`Adres: ${form.klantAdres}`);
    line(`Telefoonnummer: ${form.klantTelefoonnummer}`);
    line(`Eventuele opmerkingen: ${form.klantOpmerkingen || "-"}`);
    line(`Medewerker van HORNBACH aanwezig: ${form.hornbachAanwezigBijKlant ? "JA" : "NEE"}`);

    section("Servicepartner");
    line(`Naam servicepartner: ${form.servicepartnerNaam}`);
    line(`Eventuele opmerkingen: ${form.servicepartnerOpmerkingen || "-"}`);
    line(`Medewerker van HORNBACH aanwezig: ${form.hornbachAanwezigBijServicepartner ? "JA" : "NEE"}`);

    const hornbachVisible =
      form.hornbachMedewerkerNaam.trim() ||
      form.hornbachVestiging.trim() ||
      form.hornbachOpmerkingen.trim() ||
      getSignatureData(hornbachSigRef);

    if (hornbachVisible) {
      section("HORNBACH");
      line(`Naam medewerker: ${form.hornbachMedewerkerNaam || "-"}`);
      line(`Vestiging: ${form.hornbachVestiging || "-"}`);
      line(`Eventuele opmerkingen: ${form.hornbachOpmerkingen || "-"}`);
    }

    const addSig = (title, dataUrl) => {
      if (!dataUrl) return;
      if (y > 660) {
        doc.addPage();
        y = 42;
      }
      y += 16;
      line(title, 12, 16, true);
      doc.addImage(dataUrl, "PNG", left, y, 180, 60);
      y += 78;
    };

    addSig("Handtekening klant", getSignatureData(klantSigRef));
    addSig("Handtekening servicepartner", getSignatureData(serviceSigRef));
    addSig("Handtekening HORNBACH medewerker", getSignatureData(hornbachSigRef));

    doc.save(`${dossierTitel}.pdf`);
    return doc;
  };

  const sendMail = () => {
    if (!validate()) return;
    const subject = encodeURIComponent(`Opleverformulier ${form.opdrachtnummer || ""}`.trim());
    const body = encodeURIComponent(
      [
        "Beste,",
        "",
        `Hierbij het opleverformulier voor opdracht ${form.opdrachtnummer || "-"}.`,
        `Klant: ${form.klantnaam || "-"}`,
        `Plaats: ${form.plaats || "-"}`,
        `Datum oplevering: ${form.datumOplevering || "-"}`,
        "",
        "Let op: voeg de gegenereerde PDF als bijlage toe voordat je verzendt.",
      ].join("\n")
    );
    window.location.href = `mailto:info@sunvio.nl?subject=${subject}&body=${body}`;
  };

  const resetSignatures = () => {
    klantSigRef.current?.clear();
    serviceSigRef.current?.clear();
    hornbachSigRef.current?.clear();
  };

  return (
    <div className="page">
      <div className="container">
        <header className="hero">
          <h1>Sunvio opleverformulier</h1>
          <p>Mobiele MVP voor invullen op locatie, PDF export en direct klaarzetten voor e-mail op iPhone.</p>
        </header>

        <Card title="Basisgegevens">
          <div className="grid two">
            <Field label="Datum oplevering">
              <input
                type="date"
                value={form.datumOplevering}
                onChange={(e) => update("datumOplevering", e.target.value)}
              />
            </Field>
            <Field label="Plaats">
              <input value={form.plaats} onChange={(e) => update("plaats", e.target.value)} />
            </Field>
            <Field label="Opdrachtnummer">
              <input value={form.opdrachtnummer} onChange={(e) => update("opdrachtnummer", e.target.value)} />
            </Field>
          </div>
        </Card>

        <Card title="Opleverstaat">
          <div className="stack">
            {yesNoFields.map((item) => (
              <YesNoRow
                key={item.key}
                label={item.label}
                value={form[item.key]}
                onChange={(val) => update(item.key, val)}
              />
            ))}
            <Field label="Eventuele opmerkingen / aandachtspunten">
              <textarea
                rows="4"
                value={form.algemeneOpmerkingen}
                onChange={(e) => update("algemeneOpmerkingen", e.target.value)}
              />
            </Field>
          </div>
        </Card>

        <Card title="Klantgegevens">
          <div className="stack">
            <Field label="Klantnaam">
              <input value={form.klantnaam} onChange={(e) => update("klantnaam", e.target.value)} />
            </Field>
            <Field label="Adres">
              <input value={form.klantAdres} onChange={(e) => update("klantAdres", e.target.value)} />
            </Field>
            <Field label="Telefoonnummer">
              <input
                value={form.klantTelefoonnummer}
                onChange={(e) => update("klantTelefoonnummer", e.target.value)}
              />
            </Field>
            <Field label="Eventuele opmerkingen">
              <textarea rows="3" value={form.klantOpmerkingen} onChange={(e) => update("klantOpmerkingen", e.target.value)} />
            </Field>
            <label className="switch-row">
              <span>Medewerker van HORNBACH aanwezig</span>
              <input
                type="checkbox"
                checked={form.hornbachAanwezigBijKlant}
                onChange={(e) => update("hornbachAanwezigBijKlant", e.target.checked)}
              />
            </label>
          </div>
        </Card>

        <Card title="Servicepartner">
          <div className="stack">
            <Field label="Naam servicepartner">
              <input value={form.servicepartnerNaam} onChange={(e) => update("servicepartnerNaam", e.target.value)} />
            </Field>
            <Field label="Eventuele opmerkingen">
              <textarea
                rows="3"
                value={form.servicepartnerOpmerkingen}
                onChange={(e) => update("servicepartnerOpmerkingen", e.target.value)}
              />
            </Field>
            <label className="switch-row">
              <span>Medewerker van HORNBACH aanwezig</span>
              <input
                type="checkbox"
                checked={form.hornbachAanwezigBijServicepartner}
                onChange={(e) => update("hornbachAanwezigBijServicepartner", e.target.checked)}
              />
            </label>
          </div>
        </Card>

        <Card title="HORNBACH">
          <div className="stack">
            <Field label="Naam medewerker">
              <input
                value={form.hornbachMedewerkerNaam}
                onChange={(e) => update("hornbachMedewerkerNaam", e.target.value)}
              />
            </Field>
            <Field label="Vestiging">
              <input value={form.hornbachVestiging} onChange={(e) => update("hornbachVestiging", e.target.value)} />
            </Field>
            <Field label="Eventuele opmerkingen">
              <textarea rows="3" value={form.hornbachOpmerkingen} onChange={(e) => update("hornbachOpmerkingen", e.target.value)} />
            </Field>
          </div>
        </Card>

        <Card title="Handtekeningen">
          <div className="stack">
            <Field label="Handtekening klant">
              <div className="signature-box">
                <SignatureCanvas ref={klantSigRef} penColor="black" canvasProps={{ className: "sig-canvas" }} />
              </div>
            </Field>
            <Field label="Handtekening servicepartner">
              <div className="signature-box">
                <SignatureCanvas ref={serviceSigRef} penColor="black" canvasProps={{ className: "sig-canvas" }} />
              </div>
            </Field>
            <Field label="Handtekening HORNBACH medewerker">
              <div className="signature-box">
                <SignatureCanvas ref={hornbachSigRef} penColor="black" canvasProps={{ className: "sig-canvas" }} />
              </div>
            </Field>

            <div className="actions">
              <button type="button" className="btn secondary" onClick={resetSignatures}>
                <RotateCcw size={18} /> Wis handtekeningen
              </button>
            </div>
          </div>
        </Card>

        <Card>
          <div className="actions">
            <button type="button" className="btn primary" onClick={generatePdf}>
              <Download size={18} /> Genereer PDF
            </button>
            <button type="button" className="btn secondary" onClick={sendMail}>
              <Mail size={18} /> Mail naar info@sunvio.nl
            </button>
          </div>
        </Card>

        <div className="notice">
          In deze MVP wordt de e-mail op iPhone voorbereid via je mailapp. Voor volledig automatisch verzenden zonder
          handmatige bijlage is later een backend of e-mailservice nodig.
        </div>
      </div>
    </div>
  );
}
