use anchor_lang::prelude::*;

declare_id!("6iLC6NMVpAweZMSTSY3NURz7mh19tbp3eRQbAyPw1UkG");

#[program]
pub mod liga_futbol {
    use super::*;

    // ── EQUIPO ───────────────────────────────────────────────────────────────

    pub fn registrar_equipo(
        ctx: Context<RegistrarEquipo>,
        nombre: String,
        ciudad: String,
    ) -> Result<()> {
        require!(!nombre.is_empty(), Errores::NombreVacio);
        require!(nombre.len() <= 50, Errores::NombreMuyLargo);
        require!(!ciudad.is_empty(), Errores::CiudadVacia);

        let equipo = &mut ctx.accounts.equipo;
        equipo.nombre = nombre;
        equipo.ciudad = ciudad;
        equipo.puntos = 0;
        equipo.jugados = 0;
        equipo.ganados = 0;
        equipo.empatados = 0;
        equipo.perdidos = 0;
        equipo.goles_favor = 0;
        equipo.goles_contra = 0;
        equipo.activo = true;
        equipo.propietario = *ctx.accounts.usuario.key;
        Ok(())
    }

    pub fn toggle_equipo(ctx: Context<ModificarEquipo>) -> Result<()> {
        let equipo = &mut ctx.accounts.equipo;
        equipo.activo = !equipo.activo;
        Ok(())
    }

    pub fn eliminar_equipo(_ctx: Context<EliminarEquipo>) -> Result<()> {
        Ok(())
    }

    // ── JUGADOR ──────────────────────────────────────────────────────────────

    pub fn registrar_jugador(
        ctx: Context<RegistrarJugador>,
        nombre: String,
        posicion: Posicion,
    ) -> Result<()> {
        require!(!nombre.is_empty(), Errores::NombreVacio);
        require!(nombre.len() <= 50, Errores::NombreMuyLargo);
        require!(ctx.accounts.equipo.activo, Errores::EquipoInactivo);

        let jugador = &mut ctx.accounts.jugador;
        jugador.nombre = nombre;
        jugador.posicion = posicion;
        jugador.equipo = ctx.accounts.equipo.key();
        jugador.goles = 0;
        jugador.asistencias = 0;
        jugador.activo = true;
        jugador.propietario = *ctx.accounts.usuario.key;
        Ok(())
    }

    pub fn registrar_gol(ctx: Context<EstadisticaJugador>) -> Result<()> {
        require!(ctx.accounts.jugador.activo, Errores::JugadorInactivo);
        ctx.accounts.jugador.goles += 1;
        Ok(())
    }

    pub fn registrar_asistencia(ctx: Context<EstadisticaJugador>) -> Result<()> {
        require!(ctx.accounts.jugador.activo, Errores::JugadorInactivo);
        ctx.accounts.jugador.asistencias += 1;
        Ok(())
    }

    pub fn toggle_jugador(ctx: Context<ModificarJugador>) -> Result<()> {
        let jugador = &mut ctx.accounts.jugador;
        jugador.activo = !jugador.activo;
        Ok(())
    }

    pub fn eliminar_jugador(_ctx: Context<EliminarJugador>) -> Result<()> {
        Ok(())
    }

    // ── PARTIDO ──────────────────────────────────────────────────────────────

    pub fn registrar_partido(ctx: Context<RegistrarPartido>) -> Result<()> {
        require!(ctx.accounts.equipo_local.activo, Errores::EquipoInactivo);
        require!(ctx.accounts.equipo_visitante.activo, Errores::EquipoInactivo);
        require!(
            ctx.accounts.equipo_local.key() != ctx.accounts.equipo_visitante.key(),
            Errores::MismoEquipo
        );

        let partido = &mut ctx.accounts.partido;
        partido.equipo_local = ctx.accounts.equipo_local.key();
        partido.equipo_visitante = ctx.accounts.equipo_visitante.key();
        partido.goles_local = 0;
        partido.goles_visitante = 0;
        partido.finalizado = false;
        partido.propietario = *ctx.accounts.usuario.key;
        Ok(())
    }

    pub fn registrar_resultado(
        ctx: Context<RegistrarResultado>,
        goles_local: u32,
        goles_visitante: u32,
    ) -> Result<()> {
        require!(!ctx.accounts.partido.finalizado, Errores::PartidoYaFinalizado);

        // Actualizar goles del partido
        let partido = &mut ctx.accounts.partido;
        partido.goles_local = goles_local;
        partido.goles_visitante = goles_visitante;
        partido.finalizado = true;

        // Actualizar estadísticas de equipos
        let local = &mut ctx.accounts.equipo_local;
        let visitante = &mut ctx.accounts.equipo_visitante;

        local.jugados += 1;
        visitante.jugados += 1;
        local.goles_favor += goles_local;
        local.goles_contra += goles_visitante;
        visitante.goles_favor += goles_visitante;
        visitante.goles_contra += goles_local;

        if goles_local > goles_visitante {
            // Local gana
            local.ganados += 1;
            local.puntos += 3;
            visitante.perdidos += 1;
        } else if goles_visitante > goles_local {
            // Visitante gana
            visitante.ganados += 1;
            visitante.puntos += 3;
            local.perdidos += 1;
        } else {
            // Empate
            local.empatados += 1;
            local.puntos += 1;
            visitante.empatados += 1;
            visitante.puntos += 1;
        }

        Ok(())
    }

    pub fn eliminar_partido(_ctx: Context<EliminarPartido>) -> Result<()> {
        Ok(())
    }
}

// ── ENUMS ─────────────────────────────────────────────────────────────────────

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, InitSpace)]
pub enum Posicion {
    Portero,
    Defensa,
    Mediocampista,
    Delantero,
}

// ── STRUCTS ───────────────────────────────────────────────────────────────────

#[account]
#[derive(InitSpace)]
pub struct Equipo {
    #[max_len(50)]
    pub nombre: String,
    #[max_len(50)]
    pub ciudad: String,
    pub puntos: u32,
    pub jugados: u32,
    pub ganados: u32,
    pub empatados: u32,
    pub perdidos: u32,
    pub goles_favor: u32,
    pub goles_contra: u32,
    pub activo: bool,
    pub propietario: Pubkey,
}

#[account]
#[derive(InitSpace)]
pub struct Jugador {
    #[max_len(50)]
    pub nombre: String,
    pub posicion: Posicion,
    pub equipo: Pubkey,
    pub goles: u32,
    pub asistencias: u32,
    pub activo: bool,
    pub propietario: Pubkey,
}

#[account]
#[derive(InitSpace)]
pub struct Partido {
    pub equipo_local: Pubkey,
    pub equipo_visitante: Pubkey,
    pub goles_local: u32,
    pub goles_visitante: u32,
    pub finalizado: bool,
    pub propietario: Pubkey,
}

// ── CONTEXTOS ─────────────────────────────────────────────────────────────────

#[derive(Accounts)]
pub struct RegistrarEquipo<'info> {
    #[account(init, payer = usuario, space = Equipo::INIT_SPACE + 8)]
    pub equipo: Account<'info, Equipo>,
    #[account(mut)]
    pub usuario: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ModificarEquipo<'info> {
    #[account(mut, has_one = propietario)]
    pub equipo: Account<'info, Equipo>,
    pub propietario: Signer<'info>,
}

#[derive(Accounts)]
pub struct EliminarEquipo<'info> {
    #[account(mut, has_one = propietario, close = propietario)]
    pub equipo: Account<'info, Equipo>,
    #[account(mut)]
    pub propietario: Signer<'info>,
}

#[derive(Accounts)]
pub struct RegistrarJugador<'info> {
    #[account(init, payer = usuario, space = Jugador::INIT_SPACE + 8)]
    pub jugador: Account<'info, Jugador>,
    pub equipo: Account<'info, Equipo>,
    #[account(mut)]
    pub usuario: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct EstadisticaJugador<'info> {
    #[account(mut, has_one = propietario)]
    pub jugador: Account<'info, Jugador>,
    pub propietario: Signer<'info>,
}

#[derive(Accounts)]
pub struct ModificarJugador<'info> {
    #[account(mut, has_one = propietario)]
    pub jugador: Account<'info, Jugador>,
    pub propietario: Signer<'info>,
}

#[derive(Accounts)]
pub struct EliminarJugador<'info> {
    #[account(mut, has_one = propietario, close = propietario)]
    pub jugador: Account<'info, Jugador>,
    #[account(mut)]
    pub propietario: Signer<'info>,
}

#[derive(Accounts)]
pub struct RegistrarPartido<'info> {
    #[account(init, payer = usuario, space = Partido::INIT_SPACE + 8)]
    pub partido: Account<'info, Partido>,
    pub equipo_local: Account<'info, Equipo>,
    pub equipo_visitante: Account<'info, Equipo>,
    #[account(mut)]
    pub usuario: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct RegistrarResultado<'info> {
    #[account(mut, has_one = propietario)]
    pub partido: Account<'info, Partido>,
    #[account(mut)]
    pub equipo_local: Account<'info, Equipo>,
    #[account(mut)]
    pub equipo_visitante: Account<'info, Equipo>,
    pub propietario: Signer<'info>,
}

#[derive(Accounts)]
pub struct EliminarPartido<'info> {
    #[account(mut, has_one = propietario, close = propietario)]
    pub partido: Account<'info, Partido>,
    #[account(mut)]
    pub propietario: Signer<'info>,
}

// ── ERRORES ───────────────────────────────────────────────────────────────────

#[error_code]
pub enum Errores {
    #[msg("El nombre no puede estar vacío.")]
    NombreVacio,
    #[msg("El nombre excede los 50 caracteres.")]
    NombreMuyLargo,
    #[msg("La ciudad no puede estar vacía.")]
    CiudadVacia,
    #[msg("El equipo está inactivo.")]
    EquipoInactivo,
    #[msg("El jugador está inactivo.")]
    JugadorInactivo,
    #[msg("No puede jugar un equipo contra sí mismo.")]
    MismoEquipo,
    #[msg("Este partido ya fue finalizado.")]
    PartidoYaFinalizado,
}