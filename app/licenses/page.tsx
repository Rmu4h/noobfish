import type { Metadata } from "next";
import { Page } from "@/components/layout";

export const metadata: Metadata = {
  title: "Licenses",
  description: "Open source software and artwork used by NoobFish.",
  alternates: { canonical: "/licenses" },
};

const link = "underline hover:decoration-2";

export default function Licenses() {
  return (
    <Page>
      <article className="flex flex-col gap-4 [&_h2]:mt-2 [&_h2]:text-xl">
        <h1 className="text-[34px] leading-[1.1] tracking-[-0.03em]">Licenses</h1>
        <h2>Stockfish</h2>
        <p>
          Games are analyzed by Stockfish 19, in the unmodified{" "}
          <a className={link} href="https://github.com/nmrugg/stockfish.js/tree/v19.0.2">Stockfish.js 19.0.2</a> build by
          Nathan Rugg and Chess.com, LLC. It is a separate program under the{" "}
          <a className={link} href="/stockfish-license.txt">GNU General Public License v3</a>. Source code:{" "}
          <a className={link} href="https://github.com/nmrugg/stockfish.js">Stockfish.js</a> and{" "}
          <a className={link} href="https://github.com/official-stockfish/Stockfish">Stockfish</a>.
        </p>
        <h2>Chess pieces</h2>
        <p>
          Piece shapes by Colin M.L. Burnett (Cburnett), recolored for NoobFish and used under the BSD 3-Clause License:
        </p>
        <pre className="rounded-xl bg-soft p-4 text-sm whitespace-pre-wrap">{BSD}</pre>
        <h2>Move sounds</h2>
        <p>
          Made from{" "}
          <a className={link} href="https://freesound.org/people/JJTaynos/sounds/733927/">a recording of chess pieces</a> by
          JJTaynos on Freesound, which is in the public domain (CC0).
        </p>
        <h2>Openings</h2>
        <p>
          Book moves come from the <a className={link} href="https://github.com/lichess-org/chess-openings">chess-openings</a>{" "}
          list by Lichess, which is in the public domain (CC0).
        </p>
        <h2>Libraries and font</h2>
        <p>
          <a className={link} href="https://github.com/jhlywa/chess.js">chess.js</a> (BSD 2-Clause),{" "}
          <a className={link} href="https://nextjs.org">Next.js</a> and <a className={link} href="https://react.dev">React</a>{" "}
          (MIT), <a className={link} href="https://dexie.org">Dexie.js</a> (Apache 2.0), and the{" "}
          <a className={link} href="https://github.com/JulietaUla/Montserrat">Montserrat</a> font (SIL Open Font License).
        </p>
      </article>
    </Page>
  );
}

const BSD = `Copyright (c) Colin M.L. Burnett. All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.
2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.
3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.`;
