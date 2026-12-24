package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.clickable
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Checkroom
import androidx.compose.material.icons.filled.CompareArrows
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.PersonSearch
import androidx.compose.material.icons.outlined.RadioButtonUnchecked
import androidx.compose.material.icons.outlined.Stadium
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.GameConstants
import com.example.data.InitialData
import com.example.model.CareerScreen
import com.example.model.MigrationPhaseInfo
import com.example.model.TeamData
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.components.BroadcastStudioBackdrop
import com.example.ui.components.BroadcastTeamShield
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastBorderSubtle
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.DarkBadgeBg
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily
import com.example.ui.theme.parseHexColor

@Composable
fun MigrationHubScreen(
    team: TeamData,
    totalPlayers: Int,
    totalFieldPresets: Int,
    totalFixtures: Int,
    isJsonSaveReady: Boolean,
    onOpenScreen: (CareerScreen) -> Unit,
    onChangeTeam: () -> Unit,
    onReturnToMenu: () -> Unit
) {
    BackHandler(onBack = onReturnToMenu)

    val homeGround = InitialData.getGroundByCode(team.homeGround)
    val primary = parseHexColor(team.primaryColorHex)
    val secondary = parseHexColor(team.secondaryColorHex)

    BroadcastStudioBackdrop {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(horizontal = 16.dp, vertical = 12.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 640.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                IconButton(
                    onClick = onReturnToMenu,
                    modifier = Modifier.testTag("hub_back_menu_button")
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                        contentDescription = stringResource(R.string.cd_back),
                        tint = Color.White
                    )
                }
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(4.dp))
                        .background(DarkBadgeBg)
                        .border(1.dp, BroadcastEmerald.copy(alpha = 0.45f), RoundedCornerShape(4.dp))
                        .padding(horizontal = 10.dp, vertical = 6.dp)
                ) {
                    Text(
                        text = stringResource(R.string.phase10_badge),
                        fontFamily = JetBrainsMonoFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 10.sp,
                        letterSpacing = 0.8.sp,
                        color = BroadcastEmerald
                    )
                }
            }

            Spacer(modifier = Modifier.height(10.dp))

            LazyColumn(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f)
                    .widthIn(max = 640.dp),
                contentPadding = PaddingValues(bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                // Selected Franchise Card
                item {
                    BroadcastGlassCard(cornerRadius = 16.dp) {
                        Column(modifier = Modifier.fillMaxWidth()) {
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(7.dp)
                                    .background(Brush.horizontalGradient(listOf(primary, secondary)))
                            )
                            Column(modifier = Modifier.padding(18.dp)) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(14.dp)
                                ) {
                                    BroadcastTeamShield(team = team, size = 64.dp)
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            text = team.name.uppercase(),
                                            fontFamily = BarlowCondensedFamily,
                                            fontWeight = FontWeight.ExtraBold,
                                            fontSize = 30.sp,
                                            color = Color.White
                                        )
                                        if (homeGround != null) {
                                            Row(
                                                verticalAlignment = Alignment.CenterVertically,
                                                horizontalArrangement = Arrangement.spacedBy(5.dp)
                                            ) {
                                                Icon(
                                                    imageVector = Icons.Outlined.Stadium,
                                                    contentDescription = stringResource(R.string.cd_home_ground),
                                                    tint = BroadcastAmber,
                                                    modifier = Modifier.size(15.dp)
                                                )
                                                Text(
                                                    text = "${homeGround.name} (${homeGround.code})",
                                                    fontSize = 12.sp,
                                                    color = BroadcastAmber,
                                                    fontWeight = FontWeight.SemiBold
                                                )
                                            }
                                            Text(
                                                text = "${homeGround.pitch} · ${homeGround.weather} · ${homeGround.boundarySize} (${homeGround.dimensions})",
                                                fontSize = 11.sp,
                                                color = DarkMuted
                                            )
                                        }
                                    }
                                }

                                Spacer(modifier = Modifier.height(14.dp))

                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    StatPill("PLAYERS", "$totalPlayers", Modifier.weight(1f))
                                    StatPill("FIXTURES", "$totalFixtures", Modifier.weight(1f))
                                    StatPill("PRESETS", "$totalFieldPresets", Modifier.weight(1f))
                                }

                                Spacer(modifier = Modifier.height(8.dp))

                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    StatPill("PURSE", "${GameConstants.STARTING_PURSE_CR.toInt()} CR", Modifier.weight(1f))
                                    StatPill("SPRITES", "18", Modifier.weight(1f))
                                    StatPill(
                                        "STORAGE",
                                        if (isJsonSaveReady) stringResource(R.string.save_status_json) else stringResource(R.string.save_status_pending),
                                        Modifier.weight(1f)
                                    )
                                }

                                Spacer(modifier = Modifier.height(14.dp))

                                Text(
                                    text = stringResource(R.string.phase9_hub_subtitle),
                                    fontSize = 13.sp,
                                    color = DarkMuted,
                                    lineHeight = 19.sp
                                )

                                Spacer(modifier = Modifier.height(14.dp))

                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    Button(
                                        onClick = onChangeTeam,
                                        shape = RoundedCornerShape(10.dp),
                                        colors = ButtonDefaults.buttonColors(containerColor = BroadcastFuchsia),
                                        modifier = Modifier
                                            .weight(1f)
                                            .testTag("change_franchise_button")
                                    ) {
                                        Text(
                                            text = stringResource(R.string.phase1_change_team).uppercase(),
                                            fontFamily = BarlowCondensedFamily,
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 15.sp,
                                            letterSpacing = 1.sp
                                        )
                                    }
                                    OutlinedButton(
                                        onClick = onReturnToMenu,
                                        shape = RoundedCornerShape(10.dp),
                                        border = BorderStroke(1.dp, BroadcastBorderSubtle),
                                        modifier = Modifier
                                            .weight(1f)
                                            .testTag("return_menu_button")
                                    ) {
                                        Text(
                                            text = stringResource(R.string.phase1_return_menu).uppercase(),
                                            fontFamily = BarlowCondensedFamily,
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 15.sp,
                                            letterSpacing = 1.sp,
                                            color = Color.White
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                item {
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = stringResource(R.string.squad_studio_heading),
                        fontFamily = BarlowCondensedFamily,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 18.sp,
                        letterSpacing = 1.4.sp,
                        color = BroadcastEmerald,
                        modifier = Modifier.padding(horizontal = 4.dp)
                    )
                }

                item {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            StudioTile(
                                title = "PLAYER EDITOR",
                                subtitle = "Photo Picker & Faces",
                                icon = Icons.Filled.Edit,
                                accent = BroadcastEmerald,
                                testTag = "hub_open_editor_button",
                                onClick = { onOpenScreen(CareerScreen.EDITOR) },
                                modifier = Modifier.weight(1f)
                            )
                            StudioTile(
                                title = "JERSEY STUDIO",
                                subtitle = "52 Patterns & Kits",
                                icon = Icons.Filled.Checkroom,
                                accent = BroadcastFuchsia,
                                testTag = "hub_open_jersey_button",
                                onClick = { onOpenScreen(CareerScreen.CUSTOMIZATION) },
                                modifier = Modifier.weight(1f)
                            )
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            StudioTile(
                                title = "LINEUPS",
                                subtitle = "LU1 · LU2 · LU3",
                                icon = Icons.Filled.Groups,
                                accent = BroadcastAmber,
                                testTag = "hub_open_lineups_button",
                                onClick = { onOpenScreen(CareerScreen.LINEUPS) },
                                modifier = Modifier.weight(1f)
                            )
                            StudioTile(
                                title = "DATABASE",
                                subtitle = "$totalPlayers Players",
                                icon = Icons.Filled.PersonSearch,
                                accent = Color(0xFF38BDF8),
                                testTag = "hub_open_database_button",
                                onClick = { onOpenScreen(CareerScreen.PLAYER_DATABASE) },
                                modifier = Modifier.weight(1f)
                            )
                        }
                        StudioTile(
                            title = "PLAYER & TEAM COMPARISON",
                            subtitle = "Head-to-head format ratings & career stats",
                            icon = Icons.Filled.CompareArrows,
                            accent = BroadcastAmber,
                            testTag = "hub_open_compare_button",
                            onClick = { onOpenScreen(CareerScreen.COMPARISON) },
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }

                item {
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = stringResource(R.string.phase1_roadmap_heading),
                        fontFamily = BarlowCondensedFamily,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 18.sp,
                        letterSpacing = 1.4.sp,
                        color = BroadcastAmber,
                        modifier = Modifier.padding(horizontal = 4.dp)
                    )
                }

                items(InitialData.MIGRATION_PHASES, key = { it.phaseNumber }) { phase ->
                    MigrationPhaseRow(phase)
                }
            }
        }
    }
}

@Composable
private fun StatPill(
    label: String,
    value: String,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(8.dp))
            .background(Color(0x55000000))
            .border(1.dp, BroadcastBorderSubtle, RoundedCornerShape(8.dp))
            .padding(vertical = 8.dp, horizontal = 8.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text(
            text = label,
            fontFamily = JetBrainsMonoFamily,
            fontSize = 9.sp,
            letterSpacing = 1.sp,
            color = DarkMuted
        )
        Text(
            text = value,
            fontFamily = BarlowCondensedFamily,
            fontWeight = FontWeight.ExtraBold,
            fontSize = 18.sp,
            color = Color.White
        )
    }
}

@Composable
private fun MigrationPhaseRow(phase: MigrationPhaseInfo) {
    BroadcastGlassCard(
        cornerRadius = 12.dp,
        borderColor = if (phase.isComplete) BroadcastEmerald.copy(alpha = 0.55f) else BroadcastBorderSubtle
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(34.dp)
                    .clip(CircleShape)
                    .background(
                        if (phase.isComplete) BroadcastEmerald.copy(alpha = 0.18f) else Color(0x33FFFFFF)
                    ),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = if (phase.isComplete) Icons.Filled.CheckCircle else Icons.Outlined.RadioButtonUnchecked,
                    contentDescription = stringResource(R.string.cd_migration_status),
                    tint = if (phase.isComplete) BroadcastEmerald else DarkMuted,
                    modifier = Modifier.size(20.dp)
                )
            }
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "PHASE ${phase.phaseNumber} · ${phase.title.uppercase()}",
                    fontFamily = BarlowCondensedFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 17.sp,
                    letterSpacing = 0.6.sp,
                    color = if (phase.isComplete) BroadcastEmerald else Color.White
                )
                Text(
                    text = phase.summary,
                    fontSize = 12.sp,
                    color = DarkMuted
                )
            }
            Text(
                text = "${phase.fileCount}f",
                fontFamily = JetBrainsMonoFamily,
                fontWeight = FontWeight.Bold,
                fontSize = 11.sp,
                color = BroadcastAmber
            )
        }
    }
}

@Composable
private fun StudioTile(
    title: String,
    subtitle: String,
    icon: ImageVector,
    accent: Color,
    testTag: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    BroadcastGlassCard(
        cornerRadius = 13.dp,
        borderColor = accent.copy(alpha = 0.45f),
        modifier = modifier
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clickable(onClick = onClick)
                .testTag(testTag)
                .padding(horizontal = 12.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(38.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .background(accent.copy(alpha = 0.18f)),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = title,
                    tint = accent,
                    modifier = Modifier.size(20.dp)
                )
            }
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = title,
                    fontFamily = BarlowCondensedFamily,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 16.sp,
                    letterSpacing = 0.8.sp,
                    color = Color.White,
                    maxLines = 1
                )
                Text(
                    text = subtitle,
                    fontSize = 11.sp,
                    color = DarkMuted,
                    maxLines = 1
                )
            }
        }
    }
}

