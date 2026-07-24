<?php

namespace App\Models;

use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use NotificationChannels\WebPush\HasPushSubscriptions;

#[Fillable([
    'name',
    'first_name',
    'last_name',
    'email',
    'google_id',
    'password',
    'uses_random_password',
    'country_code',
    'ethnicity_slug',
    'timezone',
    'state',
    'city',
    'postal_code',
    'membership_tier',
    'stripe_customer_id',
    'email_verified_at',
    'status',
    'suspended_until',
    'status_reason',
])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, HasPushSubscriptions, Notifiable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'uses_random_password' => 'boolean',
            'suspended_until' => 'datetime',
        ];
    }

    public function hasPasswordLogin(): bool
    {
        return ! $this->uses_random_password;
    }

    public function profile(): HasOne
    {
        return $this->hasOne(UserProfile::class);
    }

    public function introReel(): HasOne
    {
        return $this->hasOne(IntroReel::class);
    }

    public function photos(): HasMany
    {
        return $this->hasMany(UserPhoto::class)->orderBy('position');
    }

    public function appeals(): HasMany
    {
        return $this->hasMany(AccountAppeal::class);
    }

    public function loginEvents(): HasMany
    {
        return $this->hasMany(UserLoginEvent::class);
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class);
    }

    public function membershipSubscription(): HasOne
    {
        return $this->hasOne(MembershipSubscription::class)->latestOfMany();
    }

    public function membershipTierLabel(): string
    {
        return match ($this->membership_tier ?? 'guest') {
            'member' => 'Member',
            'atelier' => 'Atelier',
            default => 'Guest',
        };
    }

    public function hasPaidMembership(): bool
    {
        return in_array($this->membership_tier ?? 'guest', ['member', 'atelier'], true);
    }

    public function isShadowbanned(): bool
    {
        return ($this->status ?? 'active') === 'shadowbanned';
    }

    public function isDiscoverRestricted(): bool
    {
        return in_array($this->status ?? 'active', ['shadowbanned', 'suspended', 'banned'], true);
    }
}
