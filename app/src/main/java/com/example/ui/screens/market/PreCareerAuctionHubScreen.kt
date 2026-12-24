package com.example.ui.screens.market

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.Gavel
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.PersonAdd
import androidx.compose.material.icons.outlined.Stadium
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.CareerSaveData
import com.example.data.InitialData
import com.example.engine.MarketRules
import com.example.model.TeamData
import com.example.ui.components.BroadcastGlassCard
import com.example.ui.components.BroadcastStudioBackdrop
import com.example.ui.components.BroadcastTeamShield
import com.example.ui.components.SectionHeading
import com.example.ui.components.TagBadge
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.BroadcastAmber
import com.example.ui.theme.BroadcastBorderSubtle
import com.example.ui.theme.BroadcastCyan
import com.example.ui.theme.BroadcastEmerald
import com.example.ui.theme.BroadcastFuchsia
import com.example.ui.theme.DarkBadgeBg
import com.example.ui.theme.DarkMuted
import com.example.ui.theme.JetBrainsMonoFamily
import com.example.ui.theme.parseHexColor

/**
 * Post-team-selection acquisition step allowing the manager to immediately enter
 * Direct Signing, launch the full Retention + 8-Pool Mega Auction, or proceed to Career Hub.
 */
@Composable
fun PreCareerAuctionHubScreen(
    save: CareerSaveData,
    teamData: TeamData,
    onStartDirectSigning: () -> Unit,
    onStartMegaAuction: () -> Unit,
    onContinueToCareerHub: () -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    val userTeam = remember(save.teams, teamData.id) {
        save.teams.firstOrNull { it.id == teamData.id } ?: save.teams.first()
    }
    val homeGround = remember(teamData.homeGround) { InitialData.getGroundByCode(teamData.homeGround) }
    val primary = parseHexColor(teamData.primaryColorHex)
    val secondary = parseHexColor(teamData.secondaryColorHex)
    val avgOvr = remember(userTeam.squad) {
        if (userTeam.squad.isEmpty()) 0 else userTeam.squad.map { MarketRules.getPlayerOvr(it) }.average().toInt()
    }
    val foreignCount = remember(userTeam.squad) { userTeam.squad.count { it.isForeign } }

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
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(
                    onClick = onBack,
                    modifier = Modifier.testTag("post_pick_back_button")
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                        contentDescription = stringResource(R.string.cd_back),
                        tint = Color.White
                    )
                }
                Spacer(modifier = Modifier.width(4.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = stringResource(R.string.post_pick_subtitle),
                        fontFamily = JetBrainsMonoFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 10.sp,
                        letterSpacing = 1.8.sp,
                        color = BroadcastAmber
                    )
                    Text(
                        text = stringResource(R.string.post_pick_title),
                        fontFamily = BarlowCondensedFamily,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 28.sp,
                        letterSpacing = 0.6.sp,
                        color = Color.White
                    )
                }
                TagBadge(text = "S${save.currentSeason}", color = BroadcastEmerald)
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
                // Selected Franchise Summary Card
                item {
                    BroadcastGlassCard(
                        cornerRadius = 16.dp,
                        borderColor = BroadcastAmber.copy(alpha = 0.50f)
                    ) {
                        Column(modifier = Modifier.fillMaxWidth()) {
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(7.dp)
                                    .background(Brush.horizontalGradient(listOf(primary, secondary, BroadcastAmber)))
                            )
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(16.dp),
                                verticalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                                ) {
                                    BroadcastTeamShield(team = teamData, size = 56.dp)
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            text = teamData.name.uppercase(),
                                            fontFamily = BarlowCondensedFamily,
                                            fontWeight = FontWeight.ExtraBold,
                                            fontSize = 24.sp,
                                            color = Color.White,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                        Row(
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(5.dp)
                                        ) {
                                            Icon(
                                                imageVector = Icons.Outlined.Stadium,
                                                contentDescription = stringResource(R.string.cd_home_ground),
                                                tint = BroadcastCyan,
                                                modifier = Modifier.size(13.dp)
                                            )
                                            Text(
                                                text = homeGround?.name ?: teamData.homeGround,
                                                fontSize = 11.sp,
                                                color = DarkMuted,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                        }
                                    }
                                }

                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    HubStatTile("SQUAD", "${userTeam.squad.size}/${MarketRules.FRANCHISE_MAX_SQUAD}", BroadcastEmerald, Modifier.weight(1f))
                                    HubStatTile("FOREIGN", "$foreignCount/${MarketRules.FRANCHISE_MAX_FOREIGN}", BroadcastFuchsia, Modifier.weight(1f))
                                    HubStatTile("AVG OVR", "$avgOvr", BroadcastCyan, Modifier.weight(1f))
                                    HubStatTile("PURSE", MarketRules.formatPKR(userTeam.purse), BroadcastAmber, Modifier.weight(1.25f))
                                }
                            }
                        }
                    }
                }

                item {
                    SectionHeading(stringResource(R.string.post_pick_choose_heading), BroadcastAmber)
                }

                // Option 1: Direct Signing
                item {
                    AcquisitionOptionCard(
                        badge = "RECOMMENDED FAST BUILD",
                        title = stringResource(R.string.post_pick_direct_title),
                        description = stringResource(R.string.post_pick_direct_desc),
                        icon = Icons.Filled.PersonAdd,
                        accent = BroadcastCyan,
                        ctaLabel = stringResource(R.string.post_pick_direct_cta),
                        testTag = "post_pick_direct_signing_button",
                        onClick = onStartDirectSigning
                    )
                }

                // Option 2: Live Mega Auction
                item {
                    AcquisitionOptionCard(
                        badge = "FULL DRAFT EXPERIENCE",
                        title = stringResource(R.string.post_pick_auction_title),
                        description = stringResource(R.string.post_pick_auction_desc),
                        icon = Icons.Filled.Gavel,
                        accent = BroadcastAmber,
                        ctaLabel = stringResource(R.string.post_pick_auction_cta),
                        testTag = "post_pick_mega_auction_button",
                        onClick = onStartMegaAuction
                    )
                }

                // Option 3: Skip to Career Hub
                item {
                    BroadcastGlassCard(
                        cornerRadius = 14.dp,
                        borderColor = BroadcastBorderSubtle,
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable(onClick = onContinueToCareerHub)
                            .testTag("post_pick_skip_card")
                    ) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(14.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(40.dp)
                                        .clip(RoundedCornerShape(10.dp))
                                        .background(BroadcastEmerald.copy(alpha = 0.16f)),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Icon(
                                        imageVector = Icons.Filled.Groups,
                                        contentDescription = null,
                                        tint = BroadcastEmerald,
                                        modifier = Modifier.size(22.dp)
                                    )
                                }
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = stringResource(R.string.post_pick_skip_title),
                                        fontFamily = BarlowCondensedFamily,
                                        fontWeight = FontWeight.ExtraBold,
                                        fontSize = 19.sp,
                                        color = Color.White
                                    )
                                    Text(
                                        text = stringResource(R.string.post_pick_skip_desc),
                                        fontSize = 11.sp,
                                        color = DarkMuted
                                    )
                                }
                            }
                            OutlinedButton(
                                onClick = onContinueToCareerHub,
                                shape = RoundedCornerShape(10.dp),
                                border = BorderStroke(1.dp, BroadcastEmerald.copy(alpha = 0.6f)),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("post_pick_skip_to_hub_button")
                            ) {
                                Text(
                                    text = stringResource(R.string.post_pick_skip_cta),
                                    fontFamily = BarlowCondensedFamily,
                                    fontWeight = FontWeight.ExtraBold,
                                    fontSize = 15.sp,
                                    letterSpacing = 0.8.sp,
                                    color = BroadcastEmerald
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Icon(
                                    imageVector = Icons.AutoMirrored.Filled.ArrowForward,
                                    contentDescription = null,
                                    tint = BroadcastEmerald,
                                    modifier = Modifier.size(16.dp)
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun HubStatTile(label: String, value: String, color: Color, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(8.dp))
            .background(DarkBadgeBg)
            .border(1.dp, BroadcastBorderSubtle, RoundedCornerShape(8.dp))
            .padding(vertical = 8.dp, horizontal = 6.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text(
            text = label,
            fontFamily = JetBrainsMonoFamily,
            fontSize = 8.sp,
            color = DarkMuted,
            maxLines = 1
        )
        Text(
            text = value,
            fontFamily = BarlowCondensedFamily,
            fontWeight = FontWeight.ExtraBold,
            fontSize = 16.sp,
            color = color,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
    }
}

@Composable
private fun AcquisitionOptionCard(
    badge: String,
    title: String,
    description: String,
    icon: ImageVector,
    accent: Color,
    ctaLabel: String,
    testTag: String,
    onClick: () -> Unit
) {
    BroadcastGlassCard(
        cornerRadius = 16.dp,
        borderColor = accent.copy(alpha = 0.55f),
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(Brush.horizontalGradient(listOf(accent.copy(alpha = 0.14f), Color.Transparent)))
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Box(
                    modifier = Modifier
                        .size(48.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(accent.copy(alpha = 0.2f))
                        .border(1.dp, accent.copy(alpha = 0.5f), RoundedCornerShape(12.dp)),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = icon,
                        contentDescription = null,
                        tint = accent,
                        modifier = Modifier.size(26.dp)
                    )
                }
                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Text(
                        text = badge,
                        fontFamily = JetBrainsMonoFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 9.sp,
                        letterSpacing = 1.sp,
                        color = accent
                    )
                    Text(
                        text = title,
                        fontFamily = BarlowCondensedFamily,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 23.sp,
                        color = Color.White
                    )
                }
            }
            Text(
                text = description,
                fontSize = 12.sp,
                color = DarkMuted,
                lineHeight = 16.sp
            )
            Button(
                onClick = onClick,
                shape = RoundedCornerShape(10.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = accent,
                    contentColor = Color(0xFF0F172A)
                ),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag(testTag)
            ) {
                Text(
                    text = ctaLabel,
                    fontFamily = BarlowCondensedFamily,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 16.sp,
                    letterSpacing = 0.8.sp
                )
                Spacer(modifier = Modifier.width(6.dp))
                Icon(
                    imageVector = Icons.AutoMirrored.Filled.ArrowForward,
                    contentDescription = null,
                    modifier = Modifier.size(16.dp)
                )
            }
        }
    }
}
