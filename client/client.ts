import * as anchor from "@coral-xyz/anchor";
import * as web3 from "@solana/web3.js";
import type { LigaFutbol } from "../target/types/liga_futbol";

// Configure the client to use the local cluster
anchor.setProvider(anchor.AnchorProvider.env());

const program = anchor.workspace.LigaFutbol as anchor.Program<LigaFutbol>;

async function runSolLeague() {
  console.log("⚽ Iniciando SolLeague...");

  const equipoLocalKp = new web3.Keypair();
  const equipoVisitanteKp = new web3.Keypair();
  const jugador1Kp = new web3.Keypair();
  const jugador2Kp = new web3.Keypair();
  const partidoKp = new web3.Keypair();

  try {
    // ── REGISTRAR EQUIPOS ───────────────────────────────────────────────────
    console.log("\n🏟️ Registrando equipos...");
    const txLocal = await program.methods
      .registrarEquipo("Chivas", "Guadalajara")
      .accounts({
        equipo: equipoLocalKp.publicKey,
        usuario: program.provider.publicKey,
        systemProgram: web3.SystemProgram.programId,
      })
      .signers([equipoLocalKp])
      .rpc();
    await program.provider.connection.confirmTransaction(txLocal);

    const txVisitante = await program.methods
      .registrarEquipo("América", "Ciudad de México")
      .accounts({
        equipo: equipoVisitanteKp.publicKey,
        usuario: program.provider.publicKey,
        systemProgram: web3.SystemProgram.programId,
      })
      .signers([equipoVisitanteKp])
      .rpc();
    await program.provider.connection.confirmTransaction(txVisitante);
    console.log("✅ Equipos registrados!");

    // ── READ EQUIPOS ────────────────────────────────────────────────────────
    const local = await program.account.equipo.fetch(equipoLocalKp.publicKey);
    const visitante = await program.account.equipo.fetch(equipoVisitanteKp.publicKey);
    console.log("\n📋 Equipos:");
    console.log(`  🔴 ${local.nombre} (${local.ciudad}) | PTS:${local.puntos} JJ:${local.jugados}`);
    console.log(`  🔵 ${visitante.nombre} (${visitante.ciudad}) | PTS:${visitante.puntos} JJ:${visitante.jugados}`);

    // ── REGISTRAR JUGADORES ─────────────────────────────────────────────────
    console.log("\n👤 Registrando jugadores...");
    const txJ1 = await program.methods
      .registrarJugador("Chicharito", { delantero: {} })
      .accounts({
        jugador: jugador1Kp.publicKey,
        equipo: equipoLocalKp.publicKey,
        usuario: program.provider.publicKey,
        systemProgram: web3.SystemProgram.programId,
      })
      .signers([jugador1Kp])
      .rpc();
    await program.provider.connection.confirmTransaction(txJ1);

    const txJ2 = await program.methods
      .registrarJugador("Memo Ochoa", { portero: {} })
      .accounts({
        jugador: jugador2Kp.publicKey,
        equipo: equipoVisitanteKp.publicKey,
        usuario: program.provider.publicKey,
        systemProgram: web3.SystemProgram.programId,
      })
      .signers([jugador2Kp])
      .rpc();
    await program.provider.connection.confirmTransaction(txJ2);
    console.log("✅ Jugadores registrados!");

    // ── REGISTRAR GOL Y ASISTENCIA ──────────────────────────────────────────
    console.log("\n⚽ Registrando gol y asistencia...");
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
    console.log(`  ⚽ ${j1.nombre} | Goles: ${j1.goles} | Asistencias: ${j1.asistencias}`);
    console.log(`  🎯 ${j2.nombre} | Goles: ${j2.goles} | Asistencias: ${j2.asistencias}`);

    // ── REGISTRAR PARTIDO ───────────────────────────────────────────────────
    console.log("\n🏟️ Registrando partido...");
    const txPartido = await program.methods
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
    await program.provider.connection.confirmTransaction(txPartido);
    console.log("✅ Partido registrado!");

    // ── REGISTRAR RESULTADO ─────────────────────────────────────────────────
    console.log("\n📊 Registrando resultado: Chivas 3 - América 1...");
    const txResultado = await program.methods
      .registrarResultado(3, 1)
      .accounts({
        partido: partidoKp.publicKey,
        equipoLocal: equipoLocalKp.publicKey,
        equipoVisitante: equipoVisitanteKp.publicKey,
        propietario: program.provider.publicKey,
      })
      .rpc();
    await program.provider.connection.confirmTransaction(txResultado);
    console.log("✅ Resultado registrado!");

    // ── READ TABLA ──────────────────────────────────────────────────────────
    const localFinal = await program.account.equipo.fetch(equipoLocalKp.publicKey);
    const visitanteFinal = await program.account.equipo.fetch(equipoVisitanteKp.publicKey);

    console.log("\n🏆 Tabla de posiciones:");
    console.log(`  1. ${localFinal.nombre} | PTS:${localFinal.puntos} JJ:${localFinal.jugados} G:${localFinal.ganados} E:${localFinal.empatados} P:${localFinal.perdidos} GF:${localFinal.golesFavor} GC:${localFinal.golesContra}`);
    console.log(`  2. ${visitanteFinal.nombre} | PTS:${visitanteFinal.puntos} JJ:${visitanteFinal.jugados} G:${visitanteFinal.ganados} E:${visitanteFinal.empatados} P:${visitanteFinal.perdidos} GF:${visitanteFinal.golesFavor} GC:${visitanteFinal.golesContra}`);

    // ── DELETE ──────────────────────────────────────────────────────────────
    console.log("\n🗑️ Limpiando cuentas...");

    await program.methods
      .eliminarPartido()
      .accounts({ partido: partidoKp.publicKey, propietario: program.provider.publicKey })
      .rpc();

    await program.methods
      .eliminarJugador()
      .accounts({ jugador: jugador1Kp.publicKey, propietario: program.provider.publicKey })
      .rpc();

    await program.methods
      .eliminarJugador()
      .accounts({ jugador: jugador2Kp.publicKey, propietario: program.provider.publicKey })
      .rpc();

    await program.methods
      .eliminarEquipo()
      .accounts({ equipo: equipoLocalKp.publicKey, propietario: program.provider.publicKey })
      .rpc();

    await program.methods
      .eliminarEquipo()
      .accounts({ equipo: equipoVisitanteKp.publicKey, propietario: program.provider.publicKey })
      .rpc();

    console.log("✅ Todas las cuentas cerradas y SOL devuelto.");

  } catch (error) {
    console.error("❌ Error:", error);
  }
}

runSolLeague();