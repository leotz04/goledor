import * as anchor from "@coral-xyz/anchor";
import assert from "assert";
import * as web3 from "@solana/web3.js";
import type { LigaFutbol } from "../target/types/liga_futbol";

describe("SolLeague", () => {
  // Configure the client to use the local cluster
  anchor.setProvider(anchor.AnchorProvider.env());

  const program = anchor.workspace.LigaFutbol as anchor.Program<LigaFutbol>;
  
  const equipoLocalKp = new web3.Keypair();
  const equipoVisitanteKp = new web3.Keypair();
  const jugador1Kp = new web3.Keypair();
  const jugador2Kp = new web3.Keypair();
  const partidoKp = new web3.Keypair();

  // ── EQUIPOS ───────────────────────────────────────────────────────────────

  it("Registra un equipo correctamente", async () => {
    const tx = await program.methods
      .registrarEquipo("Chivas", "Guadalajara")
      .accounts({
        equipo: equipoLocalKp.publicKey,
        usuario: program.provider.publicKey,
        systemProgram: web3.SystemProgram.programId,
      })
      .signers([equipoLocalKp])
      .rpc();
    await program.provider.connection.confirmTransaction(tx);

    const equipo = await program.account.equipo.fetch(equipoLocalKp.publicKey);
    assert.equal(equipo.nombre, "Chivas");
    assert.equal(equipo.ciudad, "Guadalajara");
    assert.equal(equipo.puntos, 0);
    assert.equal(equipo.jugados, 0);
    assert.equal(equipo.ganados, 0);
    assert.equal(equipo.empatados, 0);
    assert.equal(equipo.perdidos, 0);
    assert.equal(equipo.golesFavor, 0);
    assert.equal(equipo.golesContra, 0);
    assert.equal(equipo.activo, true);
    assert.equal(equipo.propietario.toBase58(), program.provider.publicKey.toBase58());
  });

  it("Registra el equipo visitante correctamente", async () => {
    const tx = await program.methods
      .registrarEquipo("América", "Ciudad de México")
      .accounts({
        equipo: equipoVisitanteKp.publicKey,
        usuario: program.provider.publicKey,
        systemProgram: web3.SystemProgram.programId,
      })
      .signers([equipoVisitanteKp])
      .rpc();
    await program.provider.connection.confirmTransaction(tx);

    const equipo = await program.account.equipo.fetch(equipoVisitanteKp.publicKey);
    assert.equal(equipo.nombre, "América");
    assert.equal(equipo.activo, true);
  });

  it("Falla al registrar equipo con nombre vacío", async () => {
    const otroKp = new web3.Keypair();
    try {
      await program.methods
        .registrarEquipo("", "Monterrey")
        .accounts({
          equipo: otroKp.publicKey,
          usuario: program.provider.publicKey,
          systemProgram: web3.SystemProgram.programId,
        })
        .signers([otroKp])
        .rpc();
      assert.fail("Debió fallar con nombre vacío");
    } catch (err) {
      assert.ok(err.message.includes("NombreVacio"));
    }
  });

  it("Falla al registrar equipo con ciudad vacía", async () => {
    const otroKp = new web3.Keypair();
    try {
      await program.methods
        .registrarEquipo("Pumas", "")
        .accounts({
          equipo: otroKp.publicKey,
          usuario: program.provider.publicKey,
          systemProgram: web3.SystemProgram.programId,
        })
        .signers([otroKp])
        .rpc();
      assert.fail("Debió fallar con ciudad vacía");
    } catch (err) {
      assert.ok(err.message.includes("CiudadVacia"));
    }
  });

  it("Toggle desactiva y reactiva un equipo", async () => {
    const tx1 = await program.methods
      .toggleEquipo()
      .accounts({
        equipo: equipoLocalKp.publicKey,
        propietario: program.provider.publicKey,
      })
      .rpc();
    await program.provider.connection.confirmTransaction(tx1);

    let equipo = await program.account.equipo.fetch(equipoLocalKp.publicKey);
    assert.equal(equipo.activo, false);

    const tx2 = await program.methods
      .toggleEquipo()
      .accounts({
        equipo: equipoLocalKp.publicKey,
        propietario: program.provider.publicKey,
      })
      .rpc();
    await program.provider.connection.confirmTransaction(tx2);

    equipo = await program.account.equipo.fetch(equipoLocalKp.publicKey);
    assert.equal(equipo.activo, true);
  });

  // ── JUGADORES ─────────────────────────────────────────────────────────────

  it("Registra un jugador correctamente", async () => {
    const tx = await program.methods
      .registrarJugador("Chicharito", { delantero: {} })
      .accounts({
        jugador: jugador1Kp.publicKey,
        equipo: equipoLocalKp.publicKey,
        usuario: program.provider.publicKey,
        systemProgram: web3.SystemProgram.programId,
      })
      .signers([jugador1Kp])
      .rpc();
    await program.provider.connection.confirmTransaction(tx);

    const jugador = await program.account.jugador.fetch(jugador1Kp.publicKey);
    assert.equal(jugador.nombre, "Chicharito");
    assert.deepEqual(jugador.posicion, { delantero: {} });
    assert.equal(jugador.goles, 0);
    assert.equal(jugador.asistencias, 0);
    assert.equal(jugador.activo, true);
  });

  it("Registra el segundo jugador correctamente", async () => {
    const tx = await program.methods
      .registrarJugador("Memo Ochoa", { portero: {} })
      .accounts({
        jugador: jugador2Kp.publicKey,
        equipo: equipoVisitanteKp.publicKey,
        usuario: program.provider.publicKey,
        systemProgram: web3.SystemProgram.programId,
      })
      .signers([jugador2Kp])
      .rpc();
    await program.provider.connection.confirmTransaction(tx);

    const jugador = await program.account.jugador.fetch(jugador2Kp.publicKey);
    assert.equal(jugador.nombre, "Memo Ochoa");
    assert.equal(jugador.activo, true);
  });

  it("Falla al registrar jugador en equipo inactivo", async () => {
    const equipoInactivoKp = new web3.Keypair();
    const jugadorTempKp = new web3.Keypair();

    await program.methods
      .registrarEquipo("Toluca", "Toluca")
      .accounts({
        equipo: equipoInactivoKp.publicKey,
        usuario: program.provider.publicKey,
        systemProgram: web3.SystemProgram.programId,
      })
      .signers([equipoInactivoKp])
      .rpc();

    await program.methods
      .toggleEquipo()
      .accounts({
        equipo: equipoInactivoKp.publicKey,
        propietario: program.provider.publicKey,
      })
      .rpc();

    try {
      await program.methods
        .registrarJugador("Test", { delantero: {} })
        .accounts({
          jugador: jugadorTempKp.publicKey,
          equipo: equipoInactivoKp.publicKey,
          usuario: program.provider.publicKey,
          systemProgram: web3.SystemProgram.programId,
        })
        .signers([jugadorTempKp])
        .rpc();
      assert.fail("Debió fallar con equipo inactivo");
    } catch (err) {
      assert.ok(err.message.includes("EquipoInactivo"));
    }
  });

  it("Registra gol y asistencia correctamente", async () => {
    const txGol = await program.methods
      .registrarGol()
      .accounts({
        jugador: jugador1Kp.publicKey,
        propietario: program.provider.publicKey,
      })
      .rpc();
    await program.provider.connection.confirmTransaction(txGol);

    const txAsistencia = await program.methods
      .registrarAsistencia()
      .accounts({
        jugador: jugador2Kp.publicKey,
        propietario: program.provider.publicKey,
      })
      .rpc();
    await program.provider.connection.confirmTransaction(txAsistencia);

    const j1 = await program.account.jugador.fetch(jugador1Kp.publicKey);
    const j2 = await program.account.jugador.fetch(jugador2Kp.publicKey);
    assert.equal(j1.goles, 1);
    assert.equal(j2.asistencias, 1);
  });

  it("Toggle desactiva y reactiva un jugador", async () => {
    const tx1 = await program.methods
      .toggleJugador()
      .accounts({
        jugador: jugador1Kp.publicKey,
        propietario: program.provider.publicKey,
      })
      .rpc();
    await program.provider.connection.confirmTransaction(tx1);

    let jugador = await program.account.jugador.fetch(jugador1Kp.publicKey);
    assert.equal(jugador.activo, false);

    const tx2 = await program.methods
      .toggleJugador()
      .accounts({
        jugador: jugador1Kp.publicKey,
        propietario: program.provider.publicKey,
      })
      .rpc();
    await program.provider.connection.confirmTransaction(tx2);

    jugador = await program.account.jugador.fetch(jugador1Kp.publicKey);
    assert.equal(jugador.activo, true);
  });

  // ── PARTIDO ───────────────────────────────────────────────────────────────

  it("Registra un partido correctamente", async () => {
    const tx = await program.methods
      .registrarPartido()
      .accounts({
        partido: partidoKp.publicKey,
        equipoLocal: equipoLocalKp.publicKey,
        equipoVisitante: equipoVisitanteKp.publicKey,
        usuario: program.provider.publicKey,
        systemProgram: web3.SystemProgram.programId,
      })
      .signers([partidoKp])
      .rpc();
    await program.provider.connection.confirmTransaction(tx);

    const partido = await program.account.partido.fetch(partidoKp.publicKey);
    assert.equal(partido.equipoLocal.toBase58(), equipoLocalKp.publicKey.toBase58());
    assert.equal(partido.equipoVisitante.toBase58(), equipoVisitanteKp.publicKey.toBase58());
    assert.equal(partido.golesLocal, 0);
    assert.equal(partido.golesVisitante, 0);
    assert.equal(partido.finalizado, false);
  });

  it("Falla al registrar partido con el mismo equipo", async () => {
    const partidoTempKp = new web3.Keypair();
    try {
      await program.methods
        .registrarPartido()
        .accounts({
          partido: partidoTempKp.publicKey,
          equipoLocal: equipoLocalKp.publicKey,
          equipoVisitante: equipoLocalKp.publicKey,
          usuario: program.provider.publicKey,
          systemProgram: web3.SystemProgram.programId,
        })
        .signers([partidoTempKp])
        .rpc();
      assert.fail("Debió fallar con mismo equipo");
    } catch (err) {
      assert.ok(err.message.includes("MismoEquipo"));
    }
  });

  // ── RESULTADO ─────────────────────────────────────────────────────────────

  it("Registra resultado y actualiza tabla correctamente", async () => {
    const tx = await program.methods
      .registrarResultado(3, 1)
      .accounts({
        partido: partidoKp.publicKey,
        equipoLocal: equipoLocalKp.publicKey,
        equipoVisitante: equipoVisitanteKp.publicKey,
        propietario: program.provider.publicKey,
      })
      .rpc();
    await program.provider.connection.confirmTransaction(tx);

    const local = await program.account.equipo.fetch(equipoLocalKp.publicKey);
    const visitante = await program.account.equipo.fetch(equipoVisitanteKp.publicKey);
    const partido = await program.account.partido.fetch(partidoKp.publicKey);

    assert.equal(local.puntos, 3);
    assert.equal(local.ganados, 1);
    assert.equal(local.jugados, 1);
    assert.equal(local.golesFavor, 3);
    assert.equal(local.golesContra, 1);

    assert.equal(visitante.puntos, 0);
    assert.equal(visitante.perdidos, 1);
    assert.equal(visitante.jugados, 1);
    assert.equal(visitante.golesFavor, 1);
    assert.equal(visitante.golesContra, 3);

    assert.equal(partido.finalizado, true);
    assert.equal(partido.golesLocal, 3);
    assert.equal(partido.golesVisitante, 1);
  });

  it("Falla al registrar resultado en partido ya finalizado", async () => {
    try {
      await program.methods
        .registrarResultado(2, 2)
        .accounts({
          partido: partidoKp.publicKey,
          equipoLocal: equipoLocalKp.publicKey,
          equipoVisitante: equipoVisitanteKp.publicKey,
          propietario: program.provider.publicKey,
        })
        .rpc();
      assert.fail("Debió fallar con partido ya finalizado");
    } catch (err) {
      assert.ok(err.message.includes("PartidoYaFinalizado"));
    }
  });

  // ── DELETE ────────────────────────────────────────────────────────────────

  it("Elimina el partido y cierra la cuenta", async () => {
    const tx = await program.methods
      .eliminarPartido()
      .accounts({
        partido: partidoKp.publicKey,
        propietario: program.provider.publicKey,
      })
      .rpc();
    await program.provider.connection.confirmTransaction(tx);

    const cuenta = await program.provider.connection.getAccountInfo(partidoKp.publicKey);
    assert.equal(cuenta, null);
  });

  it("Elimina los jugadores y cierra las cuentas", async () => {
    const tx1 = await program.methods
      .eliminarJugador()
      .accounts({ jugador: jugador1Kp.publicKey, propietario: program.provider.publicKey })
      .rpc();
    await program.provider.connection.confirmTransaction(tx1);

    const tx2 = await program.methods
      .eliminarJugador()
      .accounts({ jugador: jugador2Kp.publicKey, propietario: program.provider.publicKey })
      .rpc();
    await program.provider.connection.confirmTransaction(tx2);

    const cuenta1 = await program.provider.connection.getAccountInfo(jugador1Kp.publicKey);
    const cuenta2 = await program.provider.connection.getAccountInfo(jugador2Kp.publicKey);
    assert.equal(cuenta1, null);
    assert.equal(cuenta2, null);
  });

  it("Elimina los equipos y cierra las cuentas", async () => {
    const tx1 = await program.methods
      .eliminarEquipo()
      .accounts({ equipo: equipoLocalKp.publicKey, propietario: program.provider.publicKey })
      .rpc();
    await program.provider.connection.confirmTransaction(tx1);

    const tx2 = await program.methods
      .eliminarEquipo()
      .accounts({ equipo: equipoVisitanteKp.publicKey, propietario: program.provider.publicKey })
      .rpc();
    await program.provider.connection.confirmTransaction(tx2);

    const cuenta1 = await program.provider.connection.getAccountInfo(equipoLocalKp.publicKey);
    const cuenta2 = await program.provider.connection.getAccountInfo(equipoVisitanteKp.publicKey);
    assert.equal(cuenta1, null);
    assert.equal(cuenta2, null);
  });
});