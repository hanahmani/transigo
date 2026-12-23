import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, type AxiosResponse } from "axios";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { authApi } from "../api/auth";
import { appliquerSaisie, EtapeCode } from "../components/auth/Code";
import MotDePasseOublie from "../pages/auth/MotDePasseOublie";

const refus = (code: string, message: string) =>
  new AxiosError("refus", undefined, undefined, undefined, { status: 400, data: { code, message } } as AxiosResponse);
const cases = () => screen.getAllByLabelText(/Chiffre \d sur 6/) as HTMLInputElement[];
const saisie = () => cases().map((c) => c.value || "_").join("");

function afficher(onVerifier = vi.fn(async (_: string) => {}), delaiRenvoi = 0) {
  render(<EtapeCode telephone="+21622123456" delaiRenvoi={delaiRenvoi} libelleBouton="Valider" onVerifier={onVerifier}
                    onRenvoyer={async () => 120} onRetour={() => {}} />);
  return onVerifier;
}

describe("appliquerSaisie", () => {
  const pleines = "123456".split("");
  it("remplace le chiffre d'une case remplie, quel que soit l'ordre donné par le clavier", () => {
    expect(appliquerSaisie(pleines, 1, "9")).toEqual({ cases: "193456".split(""), focus: 2 });
    expect(appliquerSaisie(pleines, 1, "29").cases.join("")).toBe("193456");
    expect(appliquerSaisie(pleines, 1, "92").cases.join("")).toBe("193456");
    expect(appliquerSaisie(pleines, 1, "22")).toEqual({ cases: pleines, focus: 2 });
  });
  it("remplace tout le code quand six chiffres arrivent d'un coup", () => {
    expect(appliquerSaisie(pleines, 3, "987654").cases.join("")).toBe("987654");
  });
  it("vide la case quand le chiffre est effacé", () => {
    expect(appliquerSaisie(pleines, 2, "")).toEqual({ cases: ["1", "2", "", "4", "5", "6"], focus: 2 });
  });
});

describe("EtapeCode", () => {
  it("remplace un chiffre et passe à la case suivante, même si c'est le même chiffre", async () => {
    const user = userEvent.setup();
    afficher();
    await user.click(cases()[0]);
    await user.keyboard("123");
    await user.click(cases()[0]);
    await user.keyboard("9");
    expect(saisie()).toBe("923___");
    expect(document.activeElement).toBe(cases()[1]);
    await user.keyboard("2");
    expect(saisie()).toBe("923___");
    expect(document.activeElement).toBe(cases()[2]);
  });

  it("un collage remplace tout, depuis n'importe quelle case, puis le code part tout seul", async () => {
    const user = userEvent.setup();
    const verifier = afficher();
    await user.click(cases()[0]);
    await user.keyboard("111");
    await user.click(cases()[2]);
    await user.paste("Votre code : 654 321");
    expect(saisie()).toBe("654321");
    expect(verifier).toHaveBeenCalledTimes(1);
    expect(verifier).toHaveBeenCalledWith("654321");
  });

  it("après un refus : cases vides, curseur au début, message visible, et on peut retaper", async () => {
    const user = userEvent.setup();
    const verifier = afficher(vi.fn(async () => { throw refus("CODE_INCORRECT", "Code incorrect."); }));
    await user.click(cases()[0]);
    await user.keyboard("111111");
    expect(await screen.findByText("Code incorrect.")).toBeTruthy();
    expect(saisie()).toBe("______");
    expect(document.activeElement).toBe(cases()[0]);
    await user.keyboard("222222");
    expect(verifier).toHaveBeenLastCalledWith("222222");
    expect(verifier).toHaveBeenCalledTimes(2);
  });

  it("un renvoi efface l'ancienne erreur et vide les cases", async () => {
    const user = userEvent.setup();
    afficher(vi.fn(async () => { throw refus("CODE_INCORRECT", "Code incorrect."); }));
    await user.click(cases()[0]);
    await user.keyboard("111111");
    await screen.findByText("Code incorrect.");
    await user.click(cases()[0]);
    await user.keyboard("12");
    await user.click(screen.getByText("Renvoyer le code"));
    expect(screen.queryByText("Code incorrect.")).toBeNull();
    expect(saisie()).toBe("______");
    expect(document.activeElement).toBe(cases()[0]);
  });
});

describe("Mot de passe oublié", () => {
  it("vide le code refusé, puis efface l'erreur au renvoi", async () => {
    const user = userEvent.setup();
    vi.spyOn(authApi, "demandeMotDePasse").mockResolvedValue({ delaiRenvoi: 0 } as never);
    vi.spyOn(authApi, "reinitialiser").mockRejectedValue(refus("CODE_INCORRECT", "Code incorrect."));
    const { container } = render(<MemoryRouter><MotDePasseOublie /></MemoryRouter>);
    fireEvent.change(container.querySelector('input[type="tel"]')!, { target: { value: "22123456" } });
    await act(async () => { fireEvent.submit(container.querySelector("form")!); });
    await user.click(cases()[0]);
    await user.keyboard("111111");
    container.querySelectorAll('input[type="password"]').forEach((c) => fireEvent.change(c, { target: { value: "Motdepasse1" } }));
    await act(async () => { fireEvent.submit(container.querySelector("form")!); });
    expect(await screen.findByText("Code incorrect.")).toBeTruthy();
    expect(saisie()).toBe("______");
    expect(document.activeElement).toBe(cases()[0]);
    await user.click(screen.getByText("Renvoyer le code"));
    expect(screen.queryByText("Code incorrect.")).toBeNull();
  });
});
