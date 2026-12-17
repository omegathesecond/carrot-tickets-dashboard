// @vitest-environment jsdom
import {render, screen, fireEvent, waitFor, cleanup} from "@testing-library/react";
import {afterEach, expect, it, vi} from "vitest";
import {QueryClient, QueryClientProvider} from "@tanstack/react-query";
import {GrowthRateSettings, type RateVersion} from "../GrowthRateSettings";
const {admin} = vi.hoisted(() => ({admin: vi.fn()}));
vi.mock("@/lib/api", () => ({apiClient: {growthWallet: {admin}}}));
afterEach(() => {cleanup(); vi.resetAllMocks();});
const rates = {originDays:180,referralDays:28,beforeEventDays:7,afterEventDays:3,poolBps:2000,poolCapCents:10000,acquisitionPoints:50,activationPoints:25,dormancyDays:180,repeatEventPoints:250,originatorBps:2000,eventBps:6000,referrerBps:2000,preferredMultiplierBps:17500,exclusiveMultiplierBps:20000,exchangePoints:500,exchangeCreditCents:5000,creditRequestCents:1000,homepagePoints:1000,pushPoints:2500,cashlessPoints:500,featuredPoints:750,supplierPoints:1000,manualSettlementsEnabled:true,levels:[{name:"Starter",tickets:0,multiplierBps:10000,marketingCreditCents:0,cashlessDiscountBps:0}]};
const policy: RateVersion = {key:"rates-current", startsAt:"2026-12-17T00:00:00Z",pointsPerTicket:10,holdSeconds:60,rates,reason:"Initial base policy"};
function mount(active = true) { render(<QueryClientProvider client={new QueryClient({defaultOptions:{mutations:{retry:false}}})}><GrowthRateSettings policy={policy} active={active} history={[policy]} controls={[]}/></QueryClientProvider>); }
it("sends a reasoned deactivation request and exposes server failure", async () => {
 admin.mockRejectedValue(new Error("Programme update failed")); mount();
 fireEvent.change(screen.getByLabelText("Programme status reason"), {target:{value:"Stop rewards while investigating"}});
 fireEvent.click(screen.getByRole("button",{name:"Deactivate Growth Wallet"}));
 await waitFor(() => expect(admin).toHaveBeenCalledWith("/activation",{active:false,reason:"Stop rewards while investigating"}));
 expect((await screen.findByRole("alert")).textContent).toContain("Programme update failed");
});
it("publishes exact units with the version being edited", async () => {
 admin.mockResolvedValue({}); mount(false);
 fireEvent.click(screen.getByText("Reward rates and levels"));
 fireEvent.change(screen.getByLabelText("Points per paid ticket"), {target:{value:"12"}});
 fireEvent.change(screen.getByLabelText("Retained margin used for rewards (%)"), {target:{value:"15.25"}});
 fireEvent.change(screen.getByLabelText("Rate change reason"), {target:{value:"Adjust proposed base reward rates"}});
 fireEvent.click(screen.getByRole("button",{name:"Publish rates for future transactions",hidden:true}));
 await waitFor(() => expect(admin).toHaveBeenCalled());
 expect(admin.mock.calls[0][1]).toMatchObject({expectedKey:"rates-current",pointsPerTicket:12,holdSeconds:60,rates:{poolBps:1525},reason:"Adjust proposed base reward rates"});
});
